import { useMemo } from "react";
import { useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { PhonesScene, SceneProps } from "../../types";
import { clamp, lerpPose, type Pose, project, unproject } from "./iso";
import { calloutAmount, type Lift, PageStack } from "./PageStack";
import {
  Callout,
  CARD_WIDTH,
  cardSize,
  Floor,
  FloorCaption,
  FloorNumeral,
  placeGutter,
  Plane,
  SAFE,
  Stage,
  Swap,
  SWAP,
} from "./parts";
import {
  type BeatPlan,
  calloutRect,
  currentPlan,
  planBeats,
  type View,
  viewRect,
} from "./plan";

const VIEW: View = { w: 351, h: 760 };
const BEZEL = 12;
const PW = VIEW.w + BEZEL * 2;
const PH = VIEW.h + BEZEL * 2;
const LIFT: Lift = { body: 0, header: 80, target: 140, overlay: 185 };

const FLAT: Pose = { cx: 960, cy: 478, s: 1, ax: 0, az: 0, px: 0, py: 0 };
const ISO: Pose = { ...FLAT, cy: 572, s: 0.76, ax: 52, az: -30 };

const zoomAt = (plan: BeatPlan, frame: number) =>
  plan.zoomUp === undefined
    ? 0
    : ramp(frame, plan.zoomUp, plan.zoomUp + 18, 0, 1, EASE_IN_OUT) *
      (plan.zoomDown === undefined
        ? 1
        : 1 -
          ramp(frame, plan.zoomDown, plan.zoomDown + 15, 0, 1, EASE_IN_OUT));

/** Телефони: лежать розібрані в ізометрії, стають фронтально для кліків і знову розкладаються разом зі шторками. */
export const Phones: React.FC<SceneProps<PhonesScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { shots } = useProject();
  const { colors } = useTheme();
  const total = scene.durationInFrames;
  const phones = useMemo(
    () => scene.phones.map((phone) => planBeats(phone.beats, shots, VIEW)),
    [scene.phones, shots],
  );

  const count = phones.length;
  const gap = count > 1 ? Math.min(470, 1180 / (count - 1)) : 0;
  const row = (count - 1) * gap + PW;
  const lastStart = Math.max(
    0,
    ...phones.map((plans) => plans[plans.length - 1]?.start ?? 0),
  );
  const tiltAt = clamp(Math.min(lastStart + 26, total - 46), 50, total);
  const enter = 1 - ramp(frame, 18, 44, 0, 1, EASE_IN_OUT);
  const leave = ramp(frame, tiltAt, tiltAt + 18, 0, 1, EASE_IN_OUT);
  const iso = Math.max(enter, leave);
  const labels = 1 - ramp(frame, total - 21, total - 15);

  const sideOf = (index: number) =>
    index < (count - 1) / 2 ? ("left" as const) : ("right" as const);
  // Ряд телефонів відступає від картки, щоб виноска не лягала на сусідній екран.
  const room = Math.max(0, SAFE.l + CARD_WIDTH + 50 - (960 - row / 2));
  let aside = 0;
  phones.forEach((plans, index) => {
    const plan = currentPlan(plans, frame);
    if (plan?.beat.callout && calloutRect(plan, VIEW))
      aside +=
        (sideOf(index) === "left" ? room : -room) *
        ramp(calloutAmount(plan, frame), 0, 1, 0, 1, EASE_IN_OUT);
  });

  const settled = lerpPose(FLAT, ISO, iso);
  const pose: Pose = {
    ...settled,
    cx: settled.cx + clamp(aside, -room, room) * (1 - iso),
    az:
      settled.az +
      9 * ((2 * frame) / total - 1) * iso -
      4 * leave * ramp(frame, tiltAt, total, 0, 1, (t) => t),
    s: settled.s * (1 + (0.02 * frame) / total),
  };
  const numeral = unproject(pose, 150, 340);
  const origin = (index: number) => ({
    x: (index - (count - 1) / 2) * gap - PW / 2,
    y: -PH / 2,
  });

  return (
    <Stage>
      <Floor pose={pose} />
      <FloorNumeral
        pose={pose}
        x={numeral.x}
        y={numeral.y}
        size={260}
        opacity={enter * ramp(frame, 3, 14)}
      >
        {scene.index}
      </FloorNumeral>
      <Swap pose={pose} total={total} enter={false}>
        <FloorCaption
          pose={pose}
          x={-row / 2}
          y={PH / 2 + 34}
          width={row}
          grow={iso * 0.8}
          opacity={labels}
          from={14}
          index={scene.index}
          title={scene.title}
          text={scene.text}
        />
        {phones.map((plans, index) => {
          const { x, y } = origin(index);
          const from = SWAP.inFrom + index * 4;
          const drop = ramp(frame, from, from + 20);
          const opacity = ramp(frame, from, from + 9);
          const z = (1 - drop) * 420 + 30 * iso + index * 14 * iso;
          const plan = currentPlan(plans, frame);
          const aim =
            plan?.shot && plan.beat.zoom
              ? viewRect(
                  plan.shot,
                  plan.beat.zoom,
                  plan.scale,
                  plan.scrollTo,
                  VIEW,
                )
              : undefined;
          const zoom = plan && aim ? zoomAt(plan, frame) * (1 - iso) : 0;
          const hub = {
            x: x + BEZEL + (aim ? aim.x + aim.w / 2 : VIEW.w / 2),
            y: y + BEZEL + (aim ? aim.y + aim.h / 2 : VIEW.h / 2),
          };
          const at = project(pose, hub.x, hub.y);
          // Наближення на телефоні — цей телефон росте довкола елемента й стає над сусідами.
          const own: Pose =
            zoom > 0
              ? {
                  ...pose,
                  px: hub.x,
                  py: hub.y,
                  cx: at.x,
                  cy: clamp(at.y, 300, 660),
                  s: pose.s * (1 + 0.24 * zoom),
                }
              : pose;
          return (
            <div
              key={index}
              style={{
                position: "absolute",
                inset: 0,
                zIndex: zoom > 0 ? 1 : 0,
              }}
            >
              <Plane
                pose={own}
                x={x}
                y={y}
                w={PW}
                h={PH}
                opacity={opacity * iso * 0.6}
                style={{
                  borderRadius: 50,
                  background: "rgba(0,0,0,0.8)",
                  filter: "blur(26px)",
                }}
              />
              <Plane
                pose={own}
                x={x}
                y={y}
                z={z}
                w={PW}
                h={PH}
                opacity={opacity}
                style={{
                  borderRadius: 52,
                  background: colors.page,
                  boxShadow: `0 0 0 2px ${colors.chip}, 0 0 90px -20px ${colors.accent}55, 0 30px 80px -20px rgba(0,0,0,0.9)`,
                }}
              />
              <PageStack
                pose={own}
                plans={plans}
                view={VIEW}
                ox={x + BEZEL}
                oy={y + BEZEL}
                z0={z}
                explode={enter * 1.2 + leave}
                lift={LIFT}
                radiusTop={40}
                radiusBottom={40}
                overlayShift={leave}
                opacity={opacity}
                tags={labels}
              />
            </div>
          );
        })}
      </Swap>
      {phones.map((plans, index) => {
        const plan = currentPlan(plans, frame);
        const spec = plan?.beat.callout;
        const rect = plan ? calloutRect(plan, VIEW) : undefined;
        if (!plan || !spec || !rect) return null;
        const { x, y } = origin(index);
        const onPlane = {
          ...rect,
          x: rect.x + x + BEZEL,
          y: rect.y + y + BEZEL,
        };
        const side = sideOf(index);
        const shifted: Pose = {
          ...FLAT,
          cx: FLAT.cx + (side === "left" ? room : -room),
        };
        return (
          <Callout
            key={index}
            pose={pose}
            rect={onPlane}
            z={0}
            at={placeGutter(
              side,
              cardSize(spec.title, spec.text),
              project(shifted, 0, onPlane.y + onPlane.h / 2).y,
              [],
            )}
            title={spec.title}
            text={spec.text}
            from={plan.calloutIn}
            until={plan.calloutOut}
            dense
          />
        );
      })}
      <Sfx name="whoosh" at={2} volume={0.28} />
      <Sfx name="whoosh" at={tiltAt} volume={0.24} />
      {phones.map((plans, index) =>
        plans.map((plan) =>
          plan.overlay && !plan.overlay.keepIn ? (
            <Sfx
              key={`${index}-${plan.start}`}
              name="switch"
              at={plan.start + 2}
              volume={0.35}
            />
          ) : null,
        ),
      )}
    </Stage>
  );
};

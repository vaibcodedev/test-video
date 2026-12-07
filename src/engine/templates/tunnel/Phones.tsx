import { useMemo } from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { EASE_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { PhonesScene, SceneProps } from "../../types";
import { Corridor } from "./Corridor";
import { PageView } from "./PageView";
import { Callout, Caption, placeCard, SAFE } from "./parts";
import { calloutRect, currentPlan, planBeats, type View, zoomAt } from "./plan";
import { type Cam, F, lerpCam, place, type Pt, screenRect } from "./space";

const VIEW: View = { w: 351, h: 760 };
const BEZEL = 12;
const PW = VIEW.w + BEZEL * 2;
const PH = VIEW.h + BEZEL * 2;
const VP: Pt = { x: 960, y: 500 };
const ENTER = 28;
const EXIT = 14;
/** Телефони стоять уступом: кожен наступний правіше й глибше. */
const STEP = { x: 600, z: 220 };

/** Телефони стоять у коридорі на різній глибині; камера підлітає й повільно пливе повз них. */
export const Phones: React.FC<SceneProps<PhonesScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { shots, width, height } = useProject();
  const { colors } = useTheme();
  const total = scene.durationInFrames;
  const phones = useMemo(
    () =>
      scene.phones.map((phone) =>
        planBeats(phone.beats, shots, VIEW, { enter: ENTER, exit: EXIT }),
      ),
    [scene.phones, shots],
  );
  const count = phones.length;
  const middle = (count - 1) / 2;
  const spot = (index: number) => ({
    x: (index - middle) * STEP.x,
    y: 0,
    z: index * STEP.z,
  });

  const settled: Cam = {
    x: -90,
    y: -30,
    z: middle * STEP.z - F * (1 / 0.88 - 1),
  };
  const camAt = (at: number): Cam => {
    const arrive = ramp(at, 0, ENTER, 0, 1, EASE_OUT);
    const drift = ramp(at, ENTER, total, 0, 1, (v) => v);
    const cam = lerpCam(
      { x: settled.x - 260, y: settled.y, z: settled.z - 1500 },
      settled,
      arrive,
    );
    return {
      x: cam.x + 60 * drift,
      y: cam.y,
      z:
        cam.z +
        40 * drift +
        560 * ramp(at, total - EXIT, total, 0, 1, Easing.in(Easing.quad)),
    };
  };
  const cam = camAt(frame);
  const speed = cam.z - camAt(frame - 1).z;
  const leave = ramp(frame, total - EXIT + 2, total, 0, 1, (v) => v);

  const items = phones
    .map((plans, index) => {
      const plan = currentPlan(plans, frame);
      const at = spot(index);
      const world = {
        ...at,
        z: at.z - (plan ? 110 * zoomAt(plan, frame) : 0),
      };
      return { plans, plan, index, world, on: place(cam, VP, world) };
    })
    .filter((item) => item.on.dz > -F * 0.6)
    .sort((a, b) => b.on.dz - a.on.dz);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <Corridor cam={cam} vp={VP} width={width} height={height} speed={speed} />
      <div
        style={{
          position: "absolute",
          left: 1240,
          top: 856,
          width: SAFE.r - 1240,
          opacity: ramp(frame, ENTER - 6, ENTER + 10) * (1 - leave),
        }}
      >
        <Caption
          index={scene.index}
          title={scene.title}
          text={scene.text}
          size={36}
          stacked
        />
      </div>
      {items.map(({ plans, index, on }) => (
        <div
          key={index}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: PW,
            height: PH,
            boxSizing: "border-box",
            padding: BEZEL,
            borderRadius: 54,
            background: "#0b0b0c",
            boxShadow: `0 0 0 2px #3a3a3d, 0 40px 90px -30px rgba(0,0,0,0.9), 0 0 130px -40px ${colors.accent}`,
            transformOrigin: "0 0",
            transform: `translate(${on.x - (PW / 2) * on.s}px, ${on.y - (PH / 2) * on.s}px) scale(${on.s})`,
            opacity: 1 - leave,
          }}
        >
          <PageView plans={plans} view={VIEW} radius="42px" />
        </div>
      ))}
      {items.map(({ plans, plan, index, world, on }) => {
        const spec = plan?.beat.callout;
        const tight = plan ? calloutRect(plan, VIEW) : undefined;
        if (!plan || !spec || !tight) return null;
        const at = { x: world.x - PW / 2, y: world.y - PH / 2, z: world.z };
        const body = screenRect(cam, VP, at, { x: 0, y: 0, w: PW, h: PH });
        const target = screenRect(cam, VP, at, {
          ...tight,
          x: tight.x + BEZEL,
          y: tight.y + BEZEL,
        });
        return (
          <Callout
            key={`card-${index}`}
            {...placeCard(target, body, on.x > VP.x + 200 ? "left" : "right")}
            title={spec.title}
            text={spec.text}
            from={plan.calloutIn}
            until={plan.calloutOut}
          />
        );
      })}
      <Sfx name="whoosh" at={0} volume={0.26} />
      {phones.flatMap((plans, index) =>
        plans.flatMap((item) => [
          item.overlay && !item.overlay.keepIn ? (
            <Sfx
              key={`panel-${index}-${item.start}`}
              name="switch"
              at={item.panelStart}
              volume={0.4}
            />
          ) : null,
          item.clickAt !== undefined ? (
            <Sfx
              key={`click-${index}-${item.start}`}
              name="mouse-click"
              at={item.clickAt}
              volume={0.5}
            />
          ) : null,
        ]),
      )}
    </AbsoluteFill>
  );
};

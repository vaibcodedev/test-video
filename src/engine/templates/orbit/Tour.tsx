import { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

import {
  BROWSER_BAR,
  BrowserFrame,
  TabTitle,
} from "../../components/BrowserFrame";
import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp, track } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { Rect, SceneProps, TourScene } from "../../types";
import { clamp, lerpPose, mix, type Pose, project, type Pt } from "./iso";
import { calloutAmount, cascade, type Lift, PageStack } from "./PageStack";
import {
  Callout,
  cardSize,
  Floor,
  FloorCaption,
  FloorNumeral,
  placeGutter,
  Plane,
  SAFE,
  Stage,
  Swap,
} from "./parts";
import {
  type BeatPlan,
  calloutRect,
  currentPlan,
  planBeats,
  RISE,
  type View,
  viewRect,
} from "./plan";

const VIEW: View = { w: 1520, h: 780 };
const BW = VIEW.w;
const BH = BROWSER_BAR + VIEW.h;
const LIFT: Lift = { body: 40, header: 120, target: 210, overlay: 235 };
const ENTER = 34;
const EXIT = 22;

type Side = "left" | "right";

const FLAT: Pose = {
  cx: 960,
  cy: 72 + BH / 2,
  s: 1,
  ax: 0,
  az: 0,
  px: BW / 2,
  py: BH / 2,
};
const MID: Pose = { ...FLAT, cy: 542, s: 0.82, ax: 40, az: -20 };
const FULL: Pose = { ...FLAT, cx: 940, cy: 566, s: 0.72, ax: 57, az: -36 };

// Сторінка відступає вбік і звільняє поле для картки: виноска ніколи не лежить на інтерфейсі.
const gutterPose = (side: Side): Pose => ({
  ...FLAT,
  s: 0.855,
  cx: side === "right" ? 746 : 1174,
});
const apartPose = (side: Side | undefined): Pose =>
  side ? { ...MID, s: 0.72, cy: 548, cx: side === "right" ? 790 : 1170 } : MID;

const explodeAt = (plan: BeatPlan, frame: number) =>
  plan.explodeUp === undefined
    ? 0
    : (plan.first
        ? 1
        : ramp(
            frame,
            plan.explodeUp,
            plan.explodeUp + RISE,
            0,
            1,
            EASE_IN_OUT,
          )) *
      (plan.explodeDown === undefined
        ? 1
        : 1 -
          ramp(
            frame,
            plan.explodeDown,
            plan.explodeDown + RISE,
            0,
            1,
            EASE_IN_OUT,
          ));

const zoomAt = (plan: BeatPlan, frame: number) =>
  plan.zoomUp === undefined
    ? 0
    : ramp(frame, plan.zoomUp, plan.zoomUp + 18, 0, 1, EASE_IN_OUT) *
      (plan.zoomDown === undefined
        ? 1
        : 1 -
          ramp(frame, plan.zoomDown, plan.zoomDown + 15, 0, 1, EASE_IN_OUT));

function zoomPose(plan: BeatPlan, withCard: boolean): Pose {
  const rect =
    plan.shot && plan.beat.zoom
      ? viewRect(plan.shot, plan.beat.zoom, plan.scale, plan.scrollTo, VIEW)
      : undefined;
  if (!rect) return FLAT;
  const px = rect.x + rect.w / 2;
  const py = BROWSER_BAR + rect.y + rect.h / 2;
  const s = clamp(Math.min(800 / rect.w, 450 / rect.h), 1.2, 2);
  const home = project(FLAT, px, py);
  return {
    ...FLAT,
    px,
    py,
    s,
    cx: mix(home.x, withCard ? 720 : 960, 0.85),
    cy: mix(home.y, 480, 0.8),
  };
}

// Біт без виноски, кліку й панелі не стоїть стоп-кадром: сторінка ледь нахиляється й показує шапку окремим шаром.
function peekAt(plan: BeatPlan, frame: number): number {
  if (!plan.idle || plan.first) return 0;
  const from = plan.start + Math.max(plan.scrollEnd - 6, 8);
  const to = plan.end - (plan.last ? EXIT + 4 : 6);
  if (to - from < 30) return 0;
  return track(frame, [
    [from, 0],
    [from + 12, 0.22],
    [to - 12, 0.22],
    [to, 0],
  ]);
}

type Card = {
  /** Ціль у координатах площини вікна. */
  rect: Rect;
  at: Pt;
  k: number;
  /** Бік, у який відступає сторінка; під час наближення вона лишається на місці. */
  gutter?: Side;
  zoomTo?: Pose;
};

/** Тур сторінкою: вікно браузера то лежить розібране на шари, то стає фронтально. */
export const Tour: React.FC<SceneProps<TourScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { shots } = useProject();
  const { colors } = useTheme();
  const plans = useMemo(
    () => planBeats(scene.beats, shots, VIEW, { enter: ENTER, exit: EXIT }),
    [scene.beats, shots],
  );
  const cards = useMemo(
    () =>
      plans.map((plan): Card | undefined => {
        const tight = calloutRect(plan, VIEW);
        const spec = plan.beat.callout;
        if (!tight || !spec) return undefined;
        const rect = { ...tight, y: tight.y + BROWSER_BAR };
        const zoomed = plan.zoomUp !== undefined;
        const side: Side =
          !zoomed && rect.x + rect.w / 2 < BW * 0.42 ? "left" : "right";
        const k = zoomed ? 1.2 : 1;
        const size = cardSize(spec.title, spec.text, k);
        const zoomTo = zoomed ? zoomPose(plan, true) : undefined;
        const want = project(
          zoomTo ?? gutterPose(side),
          rect.x + rect.w / 2,
          rect.y + rect.h / 2,
        ).y;
        const at = placeGutter(
          side,
          size,
          clamp(want, SAFE.t + 80, SAFE.b - 80),
          plan.explodeUp === undefined || zoomed
            ? []
            : [
                {
                  pose: apartPose(side),
                  rect: { x: 0, y: 0, w: BW, h: BH + 80 },
                  levels: [
                    0,
                    LIFT.body,
                    plan.calloutOn === "page"
                      ? LIFT.body + LIFT.target
                      : LIFT.overlay,
                  ],
                },
              ],
        );
        return { rect, at, k, gutter: zoomed ? undefined : side, zoomTo };
      }),
    [plans],
  );

  const total = plans.length ? (plans[plans.length - 1]?.end ?? 1) : 1;
  const plan = currentPlan(plans, frame);
  if (!plan) return <AbsoluteFill style={{ backgroundColor: colors.page }} />;

  const index = plans.indexOf(plan);
  const card = cards[index];
  const spec = plan.beat.callout;

  const enterEnd = clamp(Math.round((plans[0]?.d ?? 60) * 0.55), 24, ENTER);
  const enter = 1 - ramp(frame, enterEnd - 16, enterEnd, 0, 1, EASE_IN_OUT);
  const leave = ramp(frame, total - EXIT, total - 8, 0, 1, EASE_IN_OUT);
  const full = Math.max(enter, leave);
  const labels = 1 - ramp(frame, total - EXIT - 2, total - EXIT + 6);

  const side = card?.gutter;
  const slidesIn = !!side && !plan.first && cards[index - 1]?.gutter !== side;
  const aside = side
    ? (slidesIn
        ? ramp(frame, plan.start + 1, plan.start + 15, 0, 1, EASE_IN_OUT)
        : 1) *
      (plan.last || cards[index + 1]?.gutter === side
        ? 1
        : 1 -
          ramp(
            frame,
            plan.calloutOut + 3,
            plan.calloutOut + 12,
            0,
            1,
            EASE_IN_OUT,
          ))
    : 0;
  const zoom = zoomAt(plan, frame);
  const apart = explodeAt(plan, frame);
  const base = side ? lerpPose(FLAT, gutterPose(side), aside) : FLAT;
  const zoomed = lerpPose(base, card?.zoomTo ?? zoomPose(plan, false), zoom);
  const posed = lerpPose(lerpPose(zoomed, apartPose(side), apart), FULL, full);

  let bump = peekAt(plan, frame);
  for (const item of plans) {
    if (item.changed && !item.byClick && item.d >= 50)
      bump = Math.max(
        bump,
        track(frame, [
          [item.start, 0],
          [item.start + 6, 0.18],
          [item.start + 16, 0],
        ]),
      );
    if (item.clickAt !== undefined)
      bump = Math.max(
        bump,
        track(frame, [
          [item.clickAt - 1, 0],
          [item.clickAt + 2, 0.1],
          [item.clickAt + 11, 0],
        ]),
      );
  }
  bump *= 1 - Math.max(apart, full);
  const settled = lerpPose(
    posed,
    { ...posed, ax: 40, az: -20, s: posed.s * 0.9 },
    bump,
  );
  // Поки стос розкладений, камера облітає його; останній біт летить у зворотний бік, щоб плавно вийти в загальний план.
  const sweep =
    plan.explodeUp === undefined
      ? 0
      : ramp(
          frame,
          plan.first ? 0 : plan.explodeUp,
          (plan.explodeDown ?? total - EXIT) + RISE,
          plan.last && !plan.first ? 1 : -1,
          plan.last && !plan.first ? -1 : 1,
          (t) => t,
        );
  const orbit = sweep * apart * (1 - full);
  const arc = Math.sin(Math.PI * apart) * (1 - full);
  const pose: Pose = {
    ...settled,
    az: settled.az + 12 * orbit + 5 * sweep * arc,
    ax: settled.ax - 4 * orbit,
    s: settled.s * (1 - 0.035 * arc) * (1 + (0.012 * frame) / total),
  };
  const explode = Math.max(apart, bump) * (1 - full) + 1.3 * full;
  const spread = Math.min(explode, 1);
  const callout = calloutAmount(plan, frame);
  const shot = plan.shot;

  return (
    <Stage>
      <Floor pose={pose} />
      <FloorNumeral
        pose={pose}
        x={-440}
        y={330}
        size={300}
        opacity={enter * ramp(frame, 3, 14)}
      >
        {scene.index}
      </FloorNumeral>
      <Swap pose={pose} total={total}>
        <Plane
          pose={pose}
          x={0}
          y={BH + 9}
          w={BW}
          h={9}
          opacity={0.55}
          style={{
            borderLeft: `2px solid ${colors.accent}`,
            borderRight: `2px solid ${colors.accent}`,
            background: `linear-gradient(${colors.accent}, ${colors.accent}) 0 50% / 100% 1.5px no-repeat`,
          }}
        />
        <FloorCaption
          pose={pose}
          x={0}
          y={BH + 26}
          width={BW}
          grow={full}
          opacity={labels}
          from={12}
          index={scene.index}
          title={scene.title}
          text={scene.text}
          spec={
            shot
              ? `${shot.width} × ${Math.round(VIEW.h / plan.scale)} px`
              : undefined
          }
        />
        <Plane
          pose={pose}
          x={0}
          y={0}
          w={BW}
          h={BH}
          style={{
            borderRadius: 20,
            boxShadow: `inset 0 0 0 1.5px ${colors.accent}55`,
            opacity: spread,
          }}
        />
        <Plane
          pose={pose}
          x={0}
          y={0}
          w={BW}
          h={BH}
          opacity={1 - ramp(spread, 0.3, 0.8)}
        >
          <BrowserFrame
            width={BW}
            height={BH}
            title={<TabTitle>{scene.tab}</TabTitle>}
          >
            {null}
          </BrowserFrame>
        </Plane>
        <PageStack
          pose={pose}
          plans={plans}
          view={VIEW}
          ox={0}
          oy={BROWSER_BAR}
          explode={explode}
          lift={LIFT}
          radiusTop={0}
          radiusBottom={20}
          tags={labels}
        />
      </Swap>
      {card && spec ? (
        <Callout
          pose={pose}
          rect={card.rect}
          z={
            plan.calloutOn === "page"
              ? LIFT.body * cascade(explode, 0) +
                LIFT.target * cascade(explode, 2) * callout
              : LIFT.overlay * cascade(explode, 3)
          }
          at={card.at}
          title={spec.title}
          text={spec.text}
          from={plan.calloutIn + (slidesIn ? 7 : 0)}
          until={plan.calloutOut}
          k={card.k}
          dense={!!card.zoomTo}
        />
      ) : null}
      <Sfx name="whoosh" at={2} volume={0.28} />
      {plans.map((item) =>
        item.explodeUp !== undefined && !item.first ? (
          <Sfx
            key={`up-${item.start}`}
            name="whoosh"
            at={item.explodeUp}
            volume={0.2}
          />
        ) : null,
      )}
      {plans.map((item) =>
        item.overlay && !item.overlay.keepIn ? (
          <Sfx
            key={`panel-${item.start}`}
            name="switch"
            at={item.start + 2}
            volume={0.4}
          />
        ) : null,
      )}
    </Stage>
  );
};

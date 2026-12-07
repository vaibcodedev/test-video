import { useMemo } from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";

import {
  BROWSER_BAR,
  BrowserFrame,
  TabTitle,
} from "../../components/BrowserFrame";
import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, EASE_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { SceneProps, TourScene } from "../../types";
import { Corridor } from "./Corridor";
import { PageView } from "./PageView";
import {
  Callout,
  Caption,
  type CardSpot,
  placeCard,
  placeCardBeside,
} from "./parts";
import {
  type BeatPlan,
  calloutRect,
  currentPlan,
  planBeats,
  type Side,
  type View,
  viewRect,
  zoomAt,
} from "./plan";
import {
  type Cam,
  camFor,
  clamp,
  F,
  lerpCam,
  mix,
  place,
  type Pt,
  screenRect,
} from "./space";

const VIEW: View = { w: 1520, h: 780 };
const BW = VIEW.w;
const BH = BROWSER_BAR + VIEW.h;
const VP: Pt = { x: 960, y: 500 };
const REST: Pt = { x: 960, y: 486 };
/** Відстань між сторінками в тунелі. */
const GAP = 1500;
const ENTER = 20;
const EXIT = 14;
const BACK = 0.84;

const center = (station: number) => ({ x: 0, y: 0, z: station * GAP });
const origin = (station: number) => ({
  x: -BW / 2,
  y: -BH / 2,
  z: station * GAP,
});
const restCam = (station: number) => camFor(center(station), REST, 1, VP);
// Камера відступає назад і вбік: сторінка звільняє поле для картки, виноска не лежить на інтерфейсі.
const gutterCam = (station: number, side: Side) =>
  camFor(
    center(station),
    { x: side === "right" ? 720 : 1200, y: REST.y },
    BACK,
    VP,
  );

function zoomCam(plan: BeatPlan, withCard: boolean): Cam | undefined {
  const rect =
    plan.shot && plan.beat.zoom
      ? viewRect(plan.shot, plan.beat.zoom, plan.scale, plan.scrollTo, VIEW)
      : undefined;
  if (!rect) return undefined;
  const px = rect.x + rect.w / 2 - BW / 2;
  const py = BROWSER_BAR + rect.y + rect.h / 2 - BH / 2;
  const s = clamp(Math.min(800 / rect.w, 450 / rect.h), 1.2, 2);
  return camFor(
    { x: px, y: py, z: plan.station * GAP },
    {
      x: mix(REST.x + px, withCard ? 700 : 960, 0.85),
      y: mix(REST.y + py, REST.y, 0.8),
    },
    s,
    VP,
  );
}

/** Тур сторінкою: камера стоїть перед сторінкою, а на зміні знімка пролітає крізь неї до наступної. */
export const Tour: React.FC<SceneProps<TourScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { shots, width, height } = useProject();
  const { colors } = useTheme();
  const plans = useMemo(
    () => planBeats(scene.beats, shots, VIEW, { enter: ENTER, exit: EXIT }),
    [scene.beats, shots],
  );
  const total = plans[plans.length - 1]?.end ?? 1;

  const rig = useMemo(() => {
    const base = plans.map((plan) =>
      plan.gutter
        ? gutterCam(plan.station, plan.gutter)
        : restCam(plan.station),
    );
    const zoom = plans.map((plan) => zoomCam(plan, !!plan.calloutOn));
    const cards = plans.map((plan, index): CardSpot | undefined => {
      const tight = calloutRect(plan, VIEW);
      if (!tight) return undefined;
      const cam = zoom[index] ?? base[index];
      if (!cam) return undefined;
      const at = origin(plan.station);
      const target = screenRect(cam, VP, at, {
        ...tight,
        y: tight.y + BROWSER_BAR,
      });
      return plan.gutter
        ? placeCard(
            target,
            screenRect(cam, VP, at, { x: 0, y: 0, w: BW, h: BH }),
            plan.gutter,
          )
        : placeCardBeside(target);
    });
    return { base, zoom, cards };
  }, [plans]);

  const camAt = (at: number): Cam => {
    const plan = currentPlan(plans, at);
    const index = plan ? plans.indexOf(plan) : -1;
    const to = rig.base[index];
    if (!plan || !to) return restCam(0);
    const from = rig.base[index - 1] ?? { ...to, z: to.z - 1300 };
    const moved = plan.first
      ? ramp(at, 0, plan.moveEnd, 0, 1, EASE_OUT)
      : ramp(at, plan.moveStart, plan.moveEnd, 0, 1, EASE_IN_OUT);
    let cam = lerpCam(from, to, moved);
    const near = rig.zoom[index];
    if (near) cam = lerpCam(cam, near, zoomAt(plan, at));
    return {
      ...cam,
      z:
        cam.z +
        640 * ramp(at, total - EXIT, total, 0, 1, Easing.in(Easing.quad)),
    };
  };

  const plan = currentPlan(plans, frame);
  if (!plan) return <AbsoluteFill style={{ backgroundColor: colors.page }} />;
  const index = plans.indexOf(plan);
  const cam = camAt(frame);
  const speed = cam.z - camAt(frame - 1).z;
  const leave = ramp(frame, total - EXIT + 2, total, 0, 1, (v) => v);
  const card = rig.cards[index];
  const spec = plan.beat.callout;
  const zoomed = zoomAt(plan, frame);

  // Сторінка, крізь яку летить камера, ближча за наступну й малюється поверх неї.
  const stations = [plan.station, plan.station - 1].flatMap((station) => {
    const own = plans.filter((item) => item.station === station);
    if (!own.length) return [];
    const at = place(cam, VP, center(station));
    if (at.dz <= -F * 0.6) return [];
    const passed = station < plan.station;
    const opacity = passed
      ? 1 - ramp(at.s, 1.05, 1.9, 0, 1, (v) => v)
      : 1 - leave;
    if (opacity <= 0) return [];
    return [{ station, own, at, opacity }];
  });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.page, overflow: "hidden" }}>
      <Corridor cam={cam} vp={VP} width={width} height={height} speed={speed} />
      {stations.map(({ station, own, at, opacity }) => (
        <div
          key={station}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: BW,
            height: BH,
            transformOrigin: "0 0",
            transform: `translate(${at.x - (BW / 2) * at.s}px, ${at.y - (BH / 2) * at.s}px) scale(${at.s})`,
            opacity,
          }}
        >
          <BrowserFrame
            width={BW}
            height={BH}
            title={<TabTitle>{scene.tab}</TabTitle>}
          >
            {null}
          </BrowserFrame>
          <div style={{ position: "absolute", left: 0, top: BROWSER_BAR }}>
            <PageView plans={own} view={VIEW} radius="0 0 22px 22px" />
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 22,
              background: "#000",
              // Сторінка в глибині тунелю тьмяна й світлішає на підльоті.
              opacity: clamp(at.dz / GAP, 0, 1) * 0.6,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 4,
              top: BH + 24,
              opacity: ramp(frame, 8, 20) * (1 - zoomed),
            }}
          >
            <Caption
              index={scene.index}
              title={scene.title}
              text={scene.text}
              width={BW - 8}
            />
          </div>
        </div>
      ))}
      {card && spec ? (
        <Callout
          {...card}
          title={spec.title}
          text={spec.text}
          from={plan.calloutIn}
          until={plan.calloutOut}
        />
      ) : null}
      <Sfx name="whoosh" at={0} volume={0.26} />
      {plans.map((item) =>
        item.changed ? (
          <Sfx
            key={`fly-${item.start}`}
            name="whoosh"
            at={item.start}
            volume={0.3}
          />
        ) : null,
      )}
      {plans.map((item) =>
        item.overlay && !item.overlay.keepIn ? (
          <Sfx
            key={`panel-${item.start}`}
            name="switch"
            at={item.panelStart}
            volume={0.4}
          />
        ) : null,
      )}
      {plans.map((item) =>
        item.clickAt !== undefined ? (
          <Sfx
            key={`click-${item.start}`}
            name="mouse-click"
            at={item.clickAt}
            volume={0.5}
          />
        ) : null,
      )}
    </AbsoluteFill>
  );
};

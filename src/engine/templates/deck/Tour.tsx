import type React from "react";
import { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { ShotView } from "../../components/ShotView";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { Rect, SceneProps, TourScene } from "../../types";
import { Page, placeNotes } from "./Page";
import {
  Caption,
  CAPTION,
  CardBack,
  deal,
  DECK,
  DISCARD,
  Felt,
  flick,
  type Flight,
  flightTransform,
  MINI,
  type Pt,
  REST,
  SAFE,
  Table,
} from "./parts";
import {
  type BeatPlan,
  clamp,
  currentPlan,
  mix,
  planBeats,
  type View,
  viewRect,
  ZOOM_IN,
  ZOOM_OUT,
} from "./plan";

const VIEW: View = { w: 1520, h: 770 };
const RIM = 10;
const HEAD = 46;
const CARD = { x: 190, y: 50, w: VIEW.w + RIM * 2, h: VIEW.h + HEAD + RIM };
const ORIGIN: Pt = { x: CARD.x + RIM, y: CARD.y + HEAD };
const CENTER: Pt = { x: CARD.x + CARD.w / 2, y: CARD.y + CARD.h / 2 };
const SMALL = MINI.w / CARD.w;
const RADIUS = 26;
const ENTER = 24;
const EXIT = 12;

type Zoom = { s: number; c: Pt; t: Pt };

function zoomOf(plan: BeatPlan): Zoom | undefined {
  if (plan.zoomUp === undefined || !plan.shot || !plan.beat.zoom)
    return undefined;
  const r = viewRect(
    plan.shot,
    plan.beat.zoom,
    plan.scale,
    plan.scrollTo,
    VIEW,
  );
  if (!r) return undefined;
  const c = { x: ORIGIN.x + r.x + r.w / 2, y: ORIGIN.y + r.y + r.h / 2 };
  const s = clamp(Math.min(820 / r.w, 430 / r.h), 1.2, 1.7);
  return {
    s,
    c,
    t: { x: (960 - c.x) * 0.8, y: (500 - c.y) * 0.8 },
  };
}

const zoomAt = (plan: BeatPlan, frame: number) =>
  plan.zoomUp === undefined
    ? 0
    : ramp(frame, plan.zoomUp, plan.zoomUp + ZOOM_IN, 0, 1, EASE_IN_OUT) *
      (plan.zoomDown === undefined
        ? 1
        : 1 -
          ramp(
            frame,
            plan.zoomDown,
            plan.zoomDown + ZOOM_OUT,
            0,
            1,
            EASE_IN_OUT,
          ));

type ShellProps = {
  readonly flight: Flight;
  readonly index: string;
  readonly tab: string;
  readonly children: React.ReactNode;
};

/** Велика картка сторінки: обідок, смужка з назвою вкладки й саме вікно. */
const Shell: React.FC<ShellProps> = ({ flight, index, tab, children }) => {
  const { Logo } = useProject();
  const { colors, fonts } = useTheme();
  return (
    <div
      style={{
        position: "absolute",
        left: CARD.x,
        top: CARD.y,
        width: CARD.w,
        height: CARD.h,
        transform: flightTransform(flight),
        opacity: flight.opacity,
        borderRadius: RADIUS,
        boxShadow: "0 60px 130px -36px rgba(0,0,0,0.95)",
      }}
    >
      {flight.back ? (
        <CardBack logo={96} radius={RADIUS} />
      ) : (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: RADIUS,
              background: colors.card,
              boxShadow: `inset 0 0 0 1px ${colors.ink}2e`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: RIM + 14,
              right: RIM + 14,
              top: 0,
              height: HEAD,
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <span
              style={{
                fontFamily: fonts.head,
                fontWeight: 600,
                fontSize: 17,
                color: colors.accent,
              }}
            >
              {index}
            </span>
            <span
              style={{
                flex: 1,
                fontFamily: fonts.text,
                fontWeight: 500,
                fontSize: 19,
                color: `${colors.ink}b0`,
                whiteSpace: "nowrap",
                overflow: "hidden",
              }}
            >
              {tab}
            </span>
            <Logo fontSize={17} />
          </div>
          <div style={{ position: "absolute", left: RIM, top: HEAD }}>
            {children}
          </div>
        </>
      )}
    </div>
  );
};

/** Тур сторінкою: картку здають із колоди, вона лежить рівно й велико; клік перевертає її, нова сторінка — нова картка. */
export const Tour: React.FC<SceneProps<TourScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { shots } = useProject();
  const { colors } = useTheme();
  const plans = useMemo(
    () => planBeats(scene.beats, shots, VIEW, { enter: ENTER, exit: EXIT }),
    [scene.beats, shots],
  );
  const zooms = useMemo(() => plans.map(zoomOf), [plans]);
  const notes = useMemo(
    () =>
      placeNotes(plans, VIEW, (plan) => {
        const zoom = zoomOf(plan);
        // Межі кадру переводяться в координати вікна сторінки з урахуванням наближення камери.
        const local = (p: Pt): Pt =>
          zoom
            ? {
                x: zoom.c.x + (p.x - zoom.t.x - zoom.c.x) / zoom.s - ORIGIN.x,
                y: zoom.c.y + (p.y - zoom.t.y - zoom.c.y) / zoom.s - ORIGIN.y,
              }
            : { x: p.x - ORIGIN.x, y: p.y - ORIGIN.y };
        const a = local({ x: SAFE.l + 20, y: SAFE.t });
        const b = local({ x: SAFE.r - 20, y: SAFE.b });
        const caption: Rect = {
          x: CAPTION.x - ORIGIN.x,
          y: CAPTION.y - ORIGIN.y - 10,
          w: CAPTION.w,
          h: CAPTION.h + 30,
        };
        return {
          bounds: { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y },
          k: zoom ? 1.15 / zoom.s : 1,
          avoid: zoom ? [] : [caption],
        };
      }),
    [plans],
  );

  const total = plans[plans.length - 1]?.end ?? 1;
  const plan = currentPlan(plans, frame);
  if (!plan) return <AbsoluteFill style={{ backgroundColor: colors.page }} />;
  const zoom = zooms[plans.indexOf(plan)];
  const z = zoom ? zoomAt(plan, frame) : 0;

  let flight: Flight = REST;
  let face: "now" | "prev" = "now";
  let gone: Flight | undefined;
  if (frame >= total - EXIT) {
    flight = flick((frame - (total - EXIT)) / EXIT, CENTER, DISCARD, SMALL);
  } else if (plan.first && frame < plan.swap) {
    flight = deal((frame - 1) / (plan.swap - 2), DECK, CENTER, SMALL);
  } else if (plan.changed && frame < plan.start + plan.swap) {
    const lt = (frame - plan.start) / plan.swap;
    if (plan.byClick) {
      const t = EASE_IN_OUT(clamp(lt, 0, 1));
      face = t < 0.5 ? "prev" : "now";
      flight = {
        ...REST,
        angle: t < 0.5 ? -t * 180 : (1 - t) * 180,
        s: 1 - 0.05 * Math.sin(Math.PI * t),
      };
    } else {
      gone = flick(
        (frame - plan.start) / (plan.swap * 0.7),
        CENTER,
        DISCARD,
        SMALL,
      );
      flight = deal(
        (frame - plan.start - 3) / (plan.swap - 4),
        DECK,
        CENTER,
        SMALL,
      );
    }
  }

  const camera: React.CSSProperties =
    zoom && z > 0
      ? {
          transformOrigin: `${zoom.c.x}px ${zoom.c.y}px`,
          // Лише 2D: з perspective шар растеризується раз і збільшена сторінка мутніє.
          transform: `translate(${zoom.t.x * z}px, ${zoom.t.y * z}px) scale(${mix(1, zoom.s, z)})`,
        }
      : {};
  const before = plan.prev;

  return (
    <AbsoluteFill>
      <Felt />
      <AbsoluteFill style={camera}>
        <Table />
        <Caption
          index={scene.index}
          title={scene.title}
          text={scene.text}
          until={total - EXIT - 4}
        />
        {gone && before?.shot ? (
          <Shell flight={gone} index={scene.index} tab={scene.tab}>
            <div
              style={{
                position: "relative",
                width: VIEW.w,
                height: VIEW.h,
                overflow: "hidden",
                borderRadius: `0 0 ${RADIUS - RIM}px ${RADIUS - RIM}px`,
              }}
            >
              <ShotView
                shot={before.shot}
                width={VIEW.w}
                height={VIEW.h}
                scroll={before.scrollTo}
              />
            </div>
          </Shell>
        ) : null}
        <Shell flight={flight} index={scene.index} tab={scene.tab}>
          <Page
            plans={plans}
            view={VIEW}
            radius={`0 0 ${RADIUS - RIM}px ${RADIUS - RIM}px`}
            notes={notes}
            face={face}
          />
        </Shell>
      </AbsoluteFill>
      <Sfx name="whoosh" at={1} volume={0.26} />
      {plans.map((item) =>
        item.changed && !item.byClick ? (
          <Sfx
            key={`deal-${item.start}`}
            name="whoosh"
            at={item.start}
            volume={0.22}
          />
        ) : null,
      )}
      {plans.map((item) =>
        item.byClick ? (
          <Sfx
            key={`flip-${item.start}`}
            name="switch"
            at={item.start + 2}
            volume={0.3}
          />
        ) : null,
      )}
    </AbsoluteFill>
  );
};

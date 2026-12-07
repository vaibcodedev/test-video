import { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

import { Sfx } from "../../components/Sfx";
import { EASE_IN_OUT, ramp } from "../../motion";
import { useProject, useTheme } from "../../project";
import type { PhonesScene, SceneProps } from "../../types";
import { Page, placeNotes } from "./Page";
import {
  Caption,
  CardBack,
  deal,
  DECK,
  Felt,
  flightTransform,
  SAFE,
  Table,
} from "./parts";
import {
  type BeatPlan,
  clamp,
  currentPlan,
  planBeats,
  type View,
  ZOOM_IN,
  ZOOM_OUT,
} from "./plan";

const VIEW: View = { w: 351, h: 760 };
const RIM = 12;
const PW = VIEW.w + RIM * 2;
const PH = VIEW.h + RIM * 2;
const RADIUS = 46;
const TOP = 54;
const DEAL_FROM = 4;
const DEAL_STEP = 7;
const DEAL_LEN = 22;

const zoomAt = (plan: BeatPlan | undefined, frame: number) =>
  !plan || plan.zoomUp === undefined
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

/** Телефони: три картки здають у руку віялом, кожна грає свої біти. */
export const Phones: React.FC<SceneProps<PhonesScene>> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { shots } = useProject();
  const { colors } = useTheme();
  const count = scene.phones.length;
  const mid = (count - 1) / 2;
  const gap = count > 1 ? Math.min(470, 1180 / (count - 1)) : 0;
  const centerOf = (index: number) => ({
    x: 960 + (index - mid) * gap,
    y: TOP + PH / 2 + Math.abs(index - mid) * 16,
  });

  const phones = useMemo(
    () =>
      scene.phones.map((phone, index) => {
        const plans = planBeats(phone.beats, shots, VIEW, {
          enter: DEAL_FROM + index * DEAL_STEP + DEAL_LEN + 2,
          exit: 0,
        });
        const c = {
          x: 960 + (index - mid) * gap,
          y: TOP + PH / 2 + Math.abs(index - mid) * 16,
        };
        const left = c.x - PW / 2 + RIM;
        const top = c.y - PH / 2 + RIM;
        const notes = placeNotes(plans, VIEW, () => ({
          bounds: {
            x: SAFE.l - left,
            y: SAFE.t - top,
            w: SAFE.r - SAFE.l,
            h: SAFE.b - SAFE.t,
          },
          k: 1,
          avoid: [],
        }));
        return { plans, notes };
      }),
    [scene.phones, shots, mid, gap],
  );

  return (
    <AbsoluteFill>
      <Felt />
      <Table />
      <Caption
        index={scene.index}
        title={scene.title}
        text={scene.text}
        from={10}
      />
      {phones.map(({ plans, notes }, index) => {
        const c = centerOf(index);
        const from = DEAL_FROM + index * DEAL_STEP;
        const rest = (index - mid) * 2.5;
        const flight = deal((frame - from) / DEAL_LEN, DECK, c, 0.4, rest);
        const plan = currentPlan(plans, frame);
        const zoom = zoomAt(plan, frame);
        const turning =
          !!plan && plan.changed && frame < plan.start + plan.swap;
        const t = turning
          ? EASE_IN_OUT(clamp((frame - plan.start) / plan.swap, 0, 1))
          : 1;
        const angle = turning ? (t < 0.5 ? -t * 180 : (1 - t) * 180) : 0;
        return (
          <div
            key={index}
            style={{
              position: "absolute",
              left: c.x - PW / 2,
              top: c.y - PH / 2,
              width: PW,
              height: PH,
              transform: flightTransform({
                ...flight,
                angle: flight.angle || angle,
                s: flight.s * (1 + 0.1 * zoom),
              }),
              opacity: flight.opacity,
              zIndex: zoom > 0 ? 2 : 1,
              borderRadius: RADIUS,
              boxShadow: "0 50px 110px -34px rgba(0,0,0,0.95)",
            }}
          >
            {flight.back ? (
              <CardBack logo={30} radius={RADIUS} />
            ) : (
              <>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: RADIUS,
                    background: colors.card,
                    boxShadow: `inset 0 0 0 1px ${colors.ink}30`,
                  }}
                />
                <div style={{ position: "absolute", left: RIM, top: RIM }}>
                  <Page
                    plans={plans}
                    view={VIEW}
                    radius={RADIUS - RIM}
                    notes={notes}
                    face={turning && t < 0.5 ? "prev" : "now"}
                  />
                </div>
              </>
            )}
          </div>
        );
      })}
      {phones.map((_, index) => (
        <Sfx
          key={index}
          name="whoosh"
          at={DEAL_FROM + index * DEAL_STEP}
          volume={0.2}
        />
      ))}
    </AbsoluteFill>
  );
};

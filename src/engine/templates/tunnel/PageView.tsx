import { Img, staticFile, useCurrentFrame } from "remotion";

import { Cursor } from "../../components/Cursor";
import { ShotView } from "../../components/ShotView";
import { ramp } from "../../motion";
import { useTheme } from "../../project";
import {
  type BeatPlan,
  calloutAmount,
  calloutRect,
  currentPlan,
  panelAt,
  scrollAt,
  type View,
  viewRect,
} from "./plan";
import { clamp } from "./space";

type PageViewProps = {
  /** Біти однієї сторінки тунелю: до свого часу вона чекає в першому стані, після — стоїть в останньому. */
  readonly plans: readonly BeatPlan[];
  readonly view: View;
  readonly radius: string;
};

const PAD = 6;

/** Сторінка у вікні: прокрутка, панель окремою площиною, піднята ціль виноски й курсор. */
export const PageView: React.FC<PageViewProps> = ({ plans, view, radius }) => {
  const frame = useCurrentFrame();
  const { colors } = useTheme();
  const first = plans[0];
  const last = plans[plans.length - 1];
  if (!first || !last) return null;
  const t = clamp(frame, first.start, last.end);
  const plan = currentPlan(plans, t) ?? first;
  const shot = plan.shot;
  if (!shot)
    return (
      <div
        style={{
          width: view.w,
          height: view.h,
          borderRadius: radius,
          background: colors.card,
        }}
      />
    );

  const scroll = scrollAt(plan, t);
  const overlay = plan.overlay;
  const panel = panelAt(plan, t, plan === last);
  const pop = calloutAmount(plan, t);
  const target = pop > 0 ? calloutRect(plan, view, scroll) : undefined;
  const big = !!target && target.w * target.h > view.w * view.h * 0.6;
  const lifted = plan.calloutOn === "page" && !big;
  const away = 1 - panel;
  const shift = overlay
    ? overlay.spec.from === "right"
      ? { x: away * (view.w - overlay.rect.x + 90), y: 0 }
      : overlay.spec.from === "left"
        ? { x: -away * (overlay.rect.x + overlay.rect.w + 90), y: 0 }
        : overlay.spec.from === "bottom"
          ? { x: 0, y: away * (view.h - overlay.rect.y + 90) }
          : { x: 0, y: -away * (overlay.rect.y + overlay.rect.h + 90) }
    : { x: 0, y: 0 };

  return (
    <div style={{ position: "relative", width: view.w, height: view.h }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          borderRadius: radius,
        }}
      >
        <ShotView shot={shot} width={view.w} height={view.h} scroll={scroll} />
        {overlay ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "#000",
              opacity: 0.55 * panel,
            }}
          />
        ) : null}
      </div>
      {overlay && panel > 0 ? (
        <div
          style={{
            position: "absolute",
            left: overlay.rect.x,
            top: overlay.rect.y,
            width: overlay.rect.w,
            height: overlay.rect.h,
            overflow: "hidden",
            borderRadius: 16,
            // Панель трохи більша за своє місце на сторінці: вона висить ближче до камери.
            transform: `translate(${shift.x}px, ${shift.y}px) scale(1.025)`,
            opacity: ramp(panel, 0, 0.3),
            boxShadow: `0 0 0 1.5px ${colors.accent}66, 0 40px 90px rgba(0,0,0,0.75), 0 0 80px -20px ${colors.accent}55`,
          }}
        >
          <Img
            src={staticFile(overlay.shot.file)}
            style={{
              position: "absolute",
              left: -overlay.src.x * overlay.scale,
              top: -overlay.src.y * overlay.scale,
              width: overlay.shot.width * overlay.scale,
              height: overlay.shot.height * overlay.scale,
              maxWidth: "none",
            }}
          />
        </div>
      ) : null}
      {target ? (
        <div
          style={{
            position: "absolute",
            left: target.x - (big ? 0 : PAD),
            top: target.y - (big ? 0 : PAD),
            width: target.w + (big ? 0 : PAD * 2),
            height: target.h + (big ? 0 : PAD * 2),
            boxSizing: "border-box",
            borderRadius: 16,
            opacity: ramp(pop, 0, 0.5),
            scale: lifted
              ? 1 + 0.035 * pop
              : plan.calloutOn === "overlay"
                ? 1.025
                : 1,
            border: `2px solid ${colors.accent}`,
            boxShadow: lifted
              ? `0 ${34 * pop}px ${80 * pop}px rgba(0,0,0,0.7), 0 0 0 6px ${colors.accent}22, 0 0 46px ${colors.accent}66`
              : `inset 0 0 0 6px ${colors.accent}22, 0 0 46px ${colors.accent}66`,
            overflow: "hidden",
          }}
        >
          {lifted ? (
            <ShotView
              shot={shot}
              width={view.w}
              height={view.h}
              scroll={scroll}
              style={{ left: -target.x + PAD - 2, top: -target.y + PAD - 2 }}
            />
          ) : null}
        </div>
      ) : null}
      {plans.map((item) => {
        if (
          item.clickAt === undefined ||
          !item.shot ||
          !item.beat.click ||
          frame < item.cursorFrom ||
          frame >= item.clickAt + 20
        )
          return null;
        const spot = viewRect(
          item.shot,
          item.beat.click,
          item.scale,
          item.scrollTo,
          view,
        );
        if (!spot) return null;
        const x = spot.x + spot.w / 2;
        const y = spot.y + spot.h / 2;
        const side = x > view.w * 0.6 ? -1 : 1;
        return (
          <div
            key={item.start}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              opacity: 1 - ramp(frame, item.clickAt + 9, item.clickAt + 19),
            }}
          >
            <Cursor
              points={[
                {
                  frame: item.cursorFrom,
                  x: clamp(x + side * 170, 20, view.w - 40),
                  y: clamp(y + 130, 20, view.h - 50),
                },
                { frame: item.clickAt - 3, x, y },
              ]}
              clicks={[item.clickAt]}
            />
          </div>
        );
      })}
    </div>
  );
};

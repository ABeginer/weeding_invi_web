import React from "react";
import { Composition } from "remotion";
import { REELS_CANVAS } from "./components/SafeZoneOverlay";
import { TestSafeZone3s } from "./compositions/TestSafeZone3s";
import {
  DEFAULT_VIRAL_PROPS,
  TemplateShowcaseViral,
  computeViralTotalFrames,
} from "./compositions/TemplateShowcaseViral";
import {
  DEFAULT_PAIN_POINT_PROPS,
  PainPointStoryViral,
  computePainPointTotalFrames,
} from "./compositions/PainPointStoryViral";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="TestSafeZone3s"
        component={TestSafeZone3s}
        durationInFrames={90}
        fps={REELS_CANVAS.fps}
        width={REELS_CANVAS.width}
        height={REELS_CANVAS.height}
        defaultProps={{
          debugSafeZone: false,
        }}
      />

      <Composition
        id="TemplateShowcaseViral"
        component={TemplateShowcaseViral}
        durationInFrames={computeViralTotalFrames(DEFAULT_VIRAL_PROPS)}
        fps={REELS_CANVAS.fps}
        width={REELS_CANVAS.width}
        height={REELS_CANVAS.height}
        defaultProps={DEFAULT_VIRAL_PROPS}
        calculateMetadata={({ props }) => ({
          durationInFrames: computeViralTotalFrames(props),
          fps: REELS_CANVAS.fps,
          width: REELS_CANVAS.width,
          height: REELS_CANVAS.height,
        })}
      />

      <Composition
        id="PainPointStoryViral"
        component={PainPointStoryViral}
        durationInFrames={computePainPointTotalFrames(DEFAULT_PAIN_POINT_PROPS)}
        fps={REELS_CANVAS.fps}
        width={REELS_CANVAS.width}
        height={REELS_CANVAS.height}
        defaultProps={DEFAULT_PAIN_POINT_PROPS}
        calculateMetadata={({ props }) => ({
          durationInFrames: computePainPointTotalFrames(props),
          fps: REELS_CANVAS.fps,
          width: REELS_CANVAS.width,
          height: REELS_CANVAS.height,
        })}
      />
    </>
  );
};

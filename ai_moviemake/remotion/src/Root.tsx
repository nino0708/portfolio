import { Composition, Folder } from "remotion";
import { calculateChipiMetadata, CHIPI_FPS, ChipiZatsugaku } from "./chipi/ChipiZatsugaku";
import { HelloWorld } from "./HelloWorld";
import { Logo } from "./HelloWorld/Logo";
import { Title } from "./HelloWorld/Title";

// Each <Composition> is an entry in the sidebar!

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        // ちぴチャンネルのお試し雑学動画。長さは声の長さから calculateMetadata で決まる
        id="ChipiZatsugaku"
        component={ChipiZatsugaku}
        durationInFrames={1}
        fps={CHIPI_FPS}
        width={1920}
        height={1080}
        defaultProps={{ durations: {} }}
        calculateMetadata={calculateChipiMetadata}
      />
      <Folder name="Elements">
        <Composition
          id="Logo"
          component={Logo}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            logoColor1: "#91EAE4",
            logoColor2: "#86A8E7",
          }}
        />
        <Composition
          id="Title"
          component={Title}
          durationInFrames={115}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            titleText: "日本語の テロップも なめらかに",
            titleColor: "#000000",
          }}
        />
      </Folder>
      <Composition
        // You can take the "id" to render a video:
        // bunx remotion render HelloWorld
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        // You can override these props for each render:
        // https://www.remotion.dev/docs/parametrized-rendering
        defaultProps={{
          titleText: "日本語の テロップも なめらかに",
          titleColor: "#000000",
        }}
      />

    </>
  );
};

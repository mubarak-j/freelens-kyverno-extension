import { Renderer } from "@freelensapp/extensions";
import svgIcon from "./kyverno.svg?raw";

const {
  Component: { Icon },
} = Renderer;

export function KyvernoIcon(props: Renderer.Component.IconProps) {
  return <Icon {...props} svg={svgIcon} />;
}

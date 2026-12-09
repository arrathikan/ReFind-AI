declare module "*.css";

declare module "*.png" {
  import type { ImageSourcePropType } from "react-native";
  const image: ImageSourcePropType;
  export default image;
}

declare module "*.webp" {
  import type { ImageSourcePropType } from "react-native";
  const image: ImageSourcePropType;
  export default image;
}

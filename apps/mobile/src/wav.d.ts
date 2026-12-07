// Metro bundles an imported sound file and gives back its asset id, which `expo-audio` takes as its source.
declare module "*.wav" {
  const asset: number;

  export default asset;
}

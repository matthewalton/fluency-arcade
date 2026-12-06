// Metro bundles an imported image and gives back its asset id, which `Image` takes as its source.
declare module "*.png" {
  const asset: number;

  export default asset;
}

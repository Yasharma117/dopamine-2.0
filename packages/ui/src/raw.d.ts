// Vite `?raw` imports — guideline/recipe markdown is pulled into stories and docs as strings.
declare module "*.md?raw" {
  const content: string;
  export default content;
}

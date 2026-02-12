/* Declarations for modules that may not have types or need resolution */
declare module '@googlemaps/js-api-loader' {
  export function setOptions(options: unknown): void;
  export function importLibrary(lib: string): Promise<unknown>;
}

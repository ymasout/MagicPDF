export {};

declare global {
  interface Window {
    engine?: {
      send: (payload: unknown) => Promise<unknown>;
    };
    dialog?: {
      openMergePdfs: () => Promise<string[]>;
      openImages: () => Promise<string[]>;
    };
    files?: {
      getInfo: (
        paths: string[],
      ) => Promise<Array<{ path: string; size: number | null }>>;
    };
  }
}

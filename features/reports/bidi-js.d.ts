declare module "bidi-js" {
  export default function bidiFactory(): {
    getEmbeddingLevels(text: string, direction: "rtl" | "ltr"): { levels: Uint8Array; paragraphs: unknown[] };
    getMirroredCharactersMap(text: string, levels: { levels: Uint8Array; paragraphs: unknown[] }): Map<number, string>;
  };
}

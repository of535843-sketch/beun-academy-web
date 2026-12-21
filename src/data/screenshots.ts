export interface AppScreenshot {
  src: string;
  alt: string;
  caption: string;
}

/** Add only owner-approved captures of the actual application. */
export const APP_SCREENSHOTS: readonly AppScreenshot[] = [];

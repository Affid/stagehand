// A plain released Stagehand version, "x.y.z": what the published config's
// `latest` and a snooze message may carry (new-version notice). Kept apart
// so the config and message schemas don't depend on the background.
export const RELEASE_VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;

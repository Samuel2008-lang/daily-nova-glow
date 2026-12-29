import { Capacitor, registerPlugin } from "@capacitor/core";

interface NddForegroundServicePlugin {
  startOrUpdate(options: { status: string }): Promise<{ started: boolean }>;
  stop(): Promise<{ stopped: boolean }>;
}

const NativeNddForegroundService = registerPlugin<NddForegroundServicePlugin>("NddForegroundService");

export const syncNddForegroundService = async (active: boolean, status: string): Promise<void> => {
  if (Capacitor.getPlatform() !== "android") return;
  if (active) {
    await NativeNddForegroundService.startOrUpdate({ status });
  } else {
    await NativeNddForegroundService.stop();
  }
};

import { fetch } from "expo/fetch";
import { Platform } from "react-native";
import { createApiClient, summarizeAvailability, type ServiceState } from "./api-client";
import { getApiConfig } from "./api-config";

export async function getServiceStatus(): Promise<ServiceState> {
  const configuration = getApiConfig(process.env.EXPO_PUBLIC_API_URL, {
    development: __DEV__,
    platform: Platform.OS === "android" ? "android" : "ios",
  });
  if (!configuration) {
    if (__DEV__) console.warn("ReFind AI service check: use a valid API origin.");
    return "unavailable";
  }
  const api = createApiClient(configuration, fetch);
  const checks = await Promise.all([api.health(), api.readiness(), api.status()]);
  if (__DEV__ && checks.some((check) => !check.ok)) {
    console.warn("ReFind AI service check: one or more endpoints could not be verified.");
  }
  return summarizeAvailability(...checks);
}

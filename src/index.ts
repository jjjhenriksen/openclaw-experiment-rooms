import { defineFeaturePlugin } from "openclaw/plugin-sdk/feature-plugin";
import { defineFeatureContract } from "openclaw/plugin-sdk/feature-contract";
const contract = defineFeatureContract({pluginId: "experiment-rooms", operations: {}, events: {}});
export default defineFeaturePlugin({
  contract,
  name: "Experiment Rooms",
  description: "Linked forks, checkpoints, and reviewed promotion for Control UI.",
  setup: () => ({}),
});

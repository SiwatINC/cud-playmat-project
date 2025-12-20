export const config = {
  mqtt: {
    host: process.env.MQTT_HOST || "localhost",
    port: parseInt(process.env.MQTT_PORT || "1883"),
    clientId: `${process.env.MQTT_CLIENT_ID_PREFIX || "playmat-nextjs"}-${Date.now()}`,
  },
  topics: {
    cmdPrefix: process.env.TOPIC_CMD_PREFIX || "playmat/cmd",
    statusPrefix: process.env.TOPIC_STATUS_PREFIX || "playmat/status",
  },
  deviceTimeout: parseInt(process.env.DEVICE_TIMEOUT || "120") * 1000, // ms
  shadowFilePath: process.env.SHADOW_FILE_PATH || "./data/shadow.json",
};

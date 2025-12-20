#ifndef MQTT_TASK_H
#define MQTT_TASK_H

#include <Arduino.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>

// MQTTTask function - runs MQTT loop continuously
void MQTTTask(void* parameter);

#endif // MQTT_TASK_H

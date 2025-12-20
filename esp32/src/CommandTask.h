#ifndef COMMAND_TASK_H
#define COMMAND_TASK_H

#include <Arduino.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>

// CommandTask function - processes MQTT commands from queue
void CommandTask(void* parameter);

#endif // COMMAND_TASK_H

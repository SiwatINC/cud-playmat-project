
#ifndef MY_DOWNLOADER_H
#define MY_DOWNLOADER_H

#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <SPIFFS.h>

class MyDownloader {
public:
  MyDownloader();
  bool downloadAndSaveFile(String url, const char* filePath);
private:
  WiFiClient wifiClient;
  WiFiClientSecure wifiClientSecure;
};

#endif

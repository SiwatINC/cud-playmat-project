#include "MyDownloader.h"
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>

// External reference to embedded certificate bundle
extern const uint8_t rootca_crt_bundle_start[] asm("_binary_src_certs_x509_crt_bundle_bin_start");
extern const uint8_t rootca_crt_bundle_end[] asm("_binary_src_certs_x509_crt_bundle_bin_end");

MyDownloader::MyDownloader() {}
bool MyDownloader::downloadAndSaveFile(String url, const char* filePath) {

  HTTPClient httpClient;
  httpClient.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  httpClient.setReuse(true);

  // Check if URL is HTTPS
  bool isHttps = url.startsWith("https://");

  if (isHttps) {
    // Use WiFiClientSecure with certificate bundle for HTTPS
    wifiClientSecure.setCACertBundle(rootca_crt_bundle_start);
    httpClient.begin(wifiClientSecure, url);
  } else {
    // Use regular WiFiClient for HTTP
    httpClient.begin(url);
  }

  Serial.print("Downloading file from: ");
  Serial.println(url);
  int httpCode = httpClient.GET();
  if (httpCode == HTTP_CODE_OK) {
    File file = SPIFFS.open(filePath, FILE_WRITE);
    if (!file) {
      Serial.println("Failed to open file for writing");
      httpClient.end();
      return 0;
    }
    Stream& response = httpClient.getStream();
    int bufferSize = 1024;
    uint8_t* buffer = new uint8_t[bufferSize];
    int bytesRead;
    int totalBytes = 0;
    while ((bytesRead = response.readBytes(buffer, bufferSize)) > 0) {
      file.write(buffer, bytesRead);
      totalBytes += bytesRead;

      // Yield periodically to allow other tasks (like MQTT) to run
      if (totalBytes % (8 * 1024) < bufferSize) {
        vTaskDelay(1 / portTICK_PERIOD_MS);
      }
    }
    delete[] buffer;
    Serial.printf("Downloaded %d bytes\n", totalBytes);
    file.close();
    httpClient.end();
    Serial.println("File downloaded and saved successfully");
    return 1;
  }  else {
    Serial.print("HTTP request failed with error code: ");
    Serial.println(httpCode);
    httpClient.end();
    return 0;
  }
}
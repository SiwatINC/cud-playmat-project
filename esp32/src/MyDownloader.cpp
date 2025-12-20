#include "MyDownloader.h"

MyDownloader::MyDownloader() {}
bool MyDownloader::downloadAndSaveFile(String url, const char* filePath) {
  
  HTTPClient httpClient;
  httpClient.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  httpClient.setReuse(true);
  httpClient.begin(url);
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
    while ((bytesRead = response.readBytes(buffer, bufferSize)) > 0) {
      file.write(buffer, bytesRead);
    }
    delete[] buffer;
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
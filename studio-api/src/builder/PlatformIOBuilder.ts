import * as fs from 'fs';
import * as path from 'path';
import { ZipArchive } from 'archiver';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export class PlatformIOBuilder {
  /**
   * Scaffolds a PlatformIO project and zips it for download.
   * No compilation is performed — the user will open the
   * downloaded folder in their local PlatformIO IDE.
   */
  public static async build(projectDir: string): Promise<string> {
    // 1. Scaffold platformio.ini
    const iniPath = path.join(projectDir, 'platformio.ini');
    const iniContent = `
; PlatformIO Project Configuration File
;
;   Build options: build flags, source filter
;   Upload options: custom upload port, speed and extra flags
;   Library options: dependencies, extra library storages
;   Advanced options: extra scripting
;
; Please visit documentation for the other options and examples
; https://docs.platformio.org/page/projectconf.html

[env:esp32-s3-relay-1ch]
platform = espressif32
board = esp32-s3-devkitc-1
framework = arduino
monitor_speed = 115200

; USE LITTLEFS INSTEAD OF SPIFFS
board_build.filesystem = littlefs

; Flash & PSRAM Settings for Waveshare ESP32-S3R8
board_upload.flash_size = 16MB
board_build.flash_mode = qio
board_build.f_flash = 80000000L
board_build.partitions = default_16MB.csv

; CRITICAL: Tell PlatformIO that PSRAM is Octal (OPI) for the S3R8 chip
board_build.arduino.memory_type = qio_opi
board_build.psram_type = opi

; USB CDC & PSRAM Flags
build_flags = 
    -D BOARD_HAS_PSRAM
    -D ARDUINO_USB_MODE=1
    -D ARDUINO_USB_CDC_ON_BOOT=1

; dependencies
; lib_ldf_mode = deep
; lib_deps = 
;    https://github.com/eModbus/eModbus.git
;    https://github.com/theelims/PsychicMqttClient.git
;    https://github.com/hoeken/PsychicHttp.git
;    bblanchon/ArduinoJson @ ^7.4.1
    `;
    fs.writeFileSync(iniPath, iniContent);

    // 2. Zip the job folder
    const jobId = path.basename(projectDir);
    const zipPath = path.join(path.dirname(projectDir), `project-${jobId}.zip`);

    await this.zipDirectory(projectDir, zipPath);
    console.log(`Project zipped: ${zipPath}`);

    // 3. Delete the raw folder to save server space
    fs.rmSync(projectDir, { recursive: true, force: true });
    console.log(`Cleaned up raw folder: ${projectDir}`);

    return zipPath;
  }

  /**
   * Compresses a directory into a .zip file using archiver.
   */
  private static zipDirectory(sourceDir: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(outputPath);
      const archive = new ZipArchive({ zlib: { level: 9 } });

      output.on('close', () => resolve());
      archive.on('error', (err) => reject(err));

      archive.pipe(output);
      // 'project' is the root folder name inside the zip
      archive.directory(sourceDir, `project-${path.basename(sourceDir)}`);
      archive.finalize();
    });
  }

  /**
   * Deletes .zip files in the workspace directory that are older than 7 days.
   * Call this on a setInterval to keep the server storage clean.
   */
  public static cleanupOldZips(workspaceDir: string): void {
    if (!fs.existsSync(workspaceDir)) return;

    const now = Date.now();
    const files = fs.readdirSync(workspaceDir);

    for (const file of files) {
      if (!file.endsWith('.zip')) continue;

      const filePath = path.join(workspaceDir, file);
      const stat = fs.statSync(filePath);
      const ageMs = now - stat.mtimeMs;

      if (ageMs > SEVEN_DAYS_MS) {
        fs.unlinkSync(filePath);
        console.log(`[CLEANUP] Deleted old zip: ${file} (age: ${Math.floor(ageMs / 86400000)} days)`);
      }
    }
  }
}

import { Module } from "@nestjs/common";
import { RoomSettingService } from "./room-setting.service";
import { RoomSettingController } from "./room-setting.controller";

@Module({
  controllers: [RoomSettingController],
  providers: [RoomSettingService],
})
export class RoomSettingModule {}

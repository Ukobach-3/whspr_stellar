import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";

import { RoomSettingsService } from "./room-settings.service";
import { UpdateRoomSettingsDto } from "./dto/room-setting.dto";

@Controller("rooms/:roomId/settings")
export class RoomSettingsController {
  constructor(private readonly settingsService: RoomSettingsService) {}

  // Get or create room settings
  @Get()
  async getSettings(@Param("roomId") roomId: string) {
    return this.settingsService.getOrCreateSettings(roomId);
  }

  // Update room settings
  @Patch()
  async updateSettings(
    @Param("roomId") roomId: string,
    @Body() dto: UpdateRoomSettingsDto
  ) {
    return this.settingsService.updateSettings(roomId, dto);
  }

  // Get pinned messages
  @Get("pinned")
  async getPinnedMessages(@Param("roomId") roomId: string) {
    return this.settingsService.getPinnedMessages(roomId);
  }

  // Pin a message
  @Post("pinned/:messageId")
  async pinMessage(
    @Param("roomId") roomId: string,
    @Param("messageId") messageId: string
  ) {
    return this.settingsService.pinMessage(roomId, messageId);
  }

  // Unpin a message
  @Delete("pinned/:pinnedId")
  @HttpCode(HttpStatus.OK)
  async unpinMessage(
    @Param("roomId") roomId: string,
    @Param("pinnedId") pinnedId: string
  ) {
    await this.settingsService.unpinMessage(roomId, pinnedId);
    return { success: true };
  }
}

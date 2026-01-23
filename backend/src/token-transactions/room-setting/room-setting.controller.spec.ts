import { Test, TestingModule } from '@nestjs/testing';
import { RoomSettingController } from './room-setting.controller';
import { RoomSettingService } from './room-setting.service';

describe('RoomSettingController', () => {
  let controller: RoomSettingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoomSettingController],
      providers: [RoomSettingService],
    }).compile();

    controller = module.get<RoomSettingController>(RoomSettingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

import Phaser from 'phaser';
import { GAME_FONT, GAME_H, GAME_W } from '../config';

export function showLoadingBar(scene: Phaser.Scene): void {
  if (scene.load.list.size === 0) return;

  const width = 460;
  const height = 34;
  const x = (GAME_W - width) / 2;
  const y = (GAME_H - height) / 2;

  const backdrop = scene.add
    .graphics()
    .fillStyle(0xd7c8c0, 1)
    .fillRoundedRect(x - 6, y - 6, width + 12, height + 12, 12)
    .lineStyle(4, 0x4a403b, 1)
    .strokeRoundedRect(x - 6, y - 6, width + 12, height + 12, 12);

  const fill = scene.add.graphics();

  const label = scene.add
    .text(GAME_W / 2, y - 34, 'Carregando aventura...', {
      fontFamily: GAME_FONT,
      fontSize: '30px',
      color: '#fde3cb',
      stroke: '#2b2019',
      strokeThickness: 5,
    })
    .setOrigin(0.5)
    .setResolution(2);

  scene.load.on('progress', (progress: number) => {
    const innerW = Math.max(0, (width - 8) * progress);
    fill
      .clear()
      .fillStyle(0xb7544b, 1)
      .fillRoundedRect(x + 4, y + 4, innerW, height - 8, 7);
  });

  scene.load.once('complete', () => {
    backdrop.destroy();
    fill.destroy();
    label.destroy();
  });
}

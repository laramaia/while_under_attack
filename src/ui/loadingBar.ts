import Phaser from 'phaser';
import { GAME_FONT, GAME_H, GAME_W } from '../config';

export function showLoadingBar(scene: Phaser.Scene): void {
  if (scene.load.list.size === 0) return;

  const baseHeight = 34;
  let lastProgress = 0;

  scene.cameras.main.centerOn(GAME_W / 2, GAME_H / 2);

  const backdrop = scene.add.graphics().setDepth(900);
  const fill = scene.add.graphics().setDepth(901);
  const label = scene.add
    .text(0, 0, 'Carregando aventura...', {
      fontFamily: GAME_FONT,
      fontSize: '30px',
      color: '#fde3cb',
      stroke: '#2b2019',
      strokeThickness: 5,
      align: 'center',
    })
    .setOrigin(0.5)
    .setResolution(2)
    .setDepth(902);

  const getMetrics = () => {
    const viewW = scene.scale.width || GAME_W;
    const viewH = scene.scale.height || GAME_H;
    const compact = viewW < 540 || viewH < 420;
    const barWidth = Math.max(220, Math.min(460, GAME_W - (compact ? 120 : 220)));
    const barHeight = compact ? 28 : baseHeight;
    const centerX = GAME_W / 2;
    const centerY = GAME_H / 2;
    const x = centerX - barWidth / 2;
    const y = centerY - barHeight / 2;

    return { centerX, centerY, compact, barWidth, barHeight, x, y };
  };

  const drawFill = (progress: number) => {
    const { barWidth, barHeight, x, y } = getMetrics();
    const clamped = Math.max(0, Math.min(1, progress));
    const innerW = Math.max(0, (barWidth - 8) * clamped);

    fill
      .clear()
      .fillStyle(0xb7544b, 1)
      .fillRoundedRect(x + 4, y + 4, innerW, barHeight - 8, 7);
  };

  const layout = () => {
    scene.cameras.main.centerOn(GAME_W / 2, GAME_H / 2);
    const { centerX, compact, barWidth, barHeight, x, y } = getMetrics();

    backdrop
      .clear()
      .fillStyle(0xd7c8c0, 1)
      .fillRoundedRect(x - 6, y - 6, barWidth + 12, barHeight + 12, 12)
      .lineStyle(4, 0x4a403b, 1)
      .strokeRoundedRect(x - 6, y - 6, barWidth + 12, barHeight + 12, 12);

    label
      .setFontSize(compact ? '22px' : '30px')
      .setPosition(centerX, y - (compact ? 26 : 34));

    drawFill(lastProgress);
  };

  const onProgress = (progress: number) => {
    lastProgress = progress;
    drawFill(progress);
  };

  const cleanup = () => {
    scene.scale.off('resize', layout);
    scene.load.off('progress', onProgress);
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    backdrop.destroy();
    fill.destroy();
    label.destroy();
  };

  layout();
  scene.scale.on('resize', layout);
  scene.load.on('progress', onProgress);
  scene.load.once('complete', cleanup);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
}
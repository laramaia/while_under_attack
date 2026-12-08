import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { AddBackground } from '../game/AddBackground';
import { setProgressUser } from '../model/progress';
import { login } from '../telemetry/auth';
import { telemetry } from '../telemetry/telemetry';
import { getVisibleArea } from '../utils/viewport';

export class LoginScene extends Phaser.Scene {
  private overlay?: HTMLDivElement;
  private background!: Phaser.GameObjects.Image;

  constructor() {
    super('LoginScene');
  }

  create(): void {
    this.background = AddBackground(this);

    const onResize = () => this.fitCamera();
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
      this.overlay?.remove();
      this.overlay = undefined;
    });

    this.aplicarTemaSalvo();
    this.overlay = this.montarFormulario();
    this.fitCamera();
  }

  private aplicarTemaSalvo(): void {
    try {
      const salvo = localStorage.getItem('wua.tema');
      if (salvo) document.documentElement.dataset.tema = salvo;
    } catch {
      /* ignore */
    }
  }

  private temaEscuro(): boolean {
    return document.documentElement.dataset.tema === 'escuro';
  }

  private fitCamera(): void {
    const { zoom, width, height } = getVisibleArea(this);

    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(GAME_W / 2, GAME_H / 2);

    this.background.setPosition(GAME_W / 2, GAME_H / 2);
    this.background.setScale(
      Math.max(width / this.background.width, height / this.background.height),
    );

    if (this.overlay) {
      const compact = this.scale.height < 640 || this.scale.width < 650;
      this.overlay.classList.toggle('wua-overlay--compact', compact);
    }
  }

  private montarFormulario(): HTMLDivElement {
    const overlay = document.createElement('div');
    overlay.className = 'wua-overlay';

    overlay.innerHTML = `
      <div class="wua-overlay-topo">
        <button type="button" class="wua-btn wua-btn--gray wua-btn--sm" data-btn-tema></button>
      </div>
      <img src="./assets/logo.png" alt="While Under Attack" class="wua-logo" />
      <form class="wua-panel" novalidate>
        <h1 class="wua-titulo">Entrar</h1>
        <p class="wua-sub">Use sua conta para jogar e salvar seu progresso.</p>
        <svg class="wua-divider" viewBox="0 0 340 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 4 5.2 Q 86 4.1, 170 5.3 Q 254 6.1, 336 4.9"
                fill="none" stroke="var(--game-line)" stroke-width="1.8" stroke-linecap="round" />
        </svg>
        <div>
          <label class="wua-label" for="wua-user">Usuário</label>
          <input id="wua-user" class="wua-input" name="usuario" placeholder="Seu usuário" autocomplete="username" required autofocus />
        </div>
        <div>
          <label class="wua-label" for="wua-pass">Senha</label>
          <input id="wua-pass" class="wua-input" name="senha" type="password" placeholder="Sua senha" autocomplete="current-password" required />
        </div>
        <p data-erro class="wua-erro" role="alert"></p>
        <button type="submit" class="wua-btn wua-btn--block">Entrar</button>
        <div class="wua-actions">
          <button type="button" class="wua-btn wua-btn--gray wua-btn--sm" data-ir-cadastro>Criar conta</button>
        </div>
      </form>
      <img src="./ui-novo/decoracao/vegetacao_e_pedras_canto_inferior_esquerdo.png"
           alt="" aria-hidden="true" class="wua-decor" />`;

    const btnTema = overlay.querySelector('[data-btn-tema]') as HTMLButtonElement;
    const updateThemeLabel = () => {
      btnTema.textContent = this.temaEscuro() ? 'Modo claro' : 'Modo escuro';
    };
    updateThemeLabel();
    btnTema.addEventListener('click', () => {
      const proximo = this.temaEscuro() ? 'claro' : 'escuro';
      document.documentElement.dataset.tema = proximo;
      try {
        localStorage.setItem('wua.tema', proximo);
      } catch {
        /* ignore */
      }
      updateThemeLabel();
    });

    overlay.querySelector('[data-ir-cadastro]')?.addEventListener('click', () => {
      this.scene.start('RegisterScene');
    });

    const form = overlay.querySelector('form') as HTMLFormElement;
    const erro = overlay.querySelector('[data-erro]') as HTMLParagraphElement;
    const botao = overlay.querySelector('button[type="submit"]') as HTMLButtonElement;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dados = new FormData(form);
      const usuario = String(dados.get('usuario') ?? '').trim();
      const senha = String(dados.get('senha') ?? '');
      if (!usuario || !senha) {
        erro.textContent = 'Preencha usuário e senha.';
        return;
      }

      botao.disabled = true;
      botao.textContent = 'Entrando...';
      erro.textContent = '';

      try {
        const sessao = await login(usuario, senha);
        setProgressUser(sessao.jogador_id);
        if (sessao.perfil === 'jogador') {
          const jogadorId = Number(sessao.jogador_id);
          if (Number.isFinite(jogadorId)) {
            telemetry.iniciarSessao(sessao.token, jogadorId);
          }
        }
        this.scene.start('StartScene');
      } catch (err) {
        erro.textContent =
          err instanceof Error && err.message === 'credenciais'
            ? 'Usuário ou senha incorretos.'
            : 'Não foi possível conectar ao servidor.';
        botao.disabled = false;
        botao.textContent = 'Entrar';
      }
    });

    document.body.appendChild(overlay);
    return overlay;
  }
}
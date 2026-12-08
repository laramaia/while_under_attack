import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { AddBackground } from '../game/AddBackground';
import { setProgressUser } from '../model/progress';
import { login } from '../telemetry/auth';
import { telemetry } from '../telemetry/telemetry';
import { getVisibleArea } from '../utils/viewport';

export interface RegisterResult {
  jogador_id: string;
  token?: string;
  perfil?: string;
}

export async function registerUser(usuario: string, senha: string): Promise<RegisterResult> {
  const baseUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ?? '';
  const response = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario, senha }),
  });

  if (!response.ok) {
    if (response.status === 409) {
      throw new Error('usuario_existente');
    }
    throw new Error('cadastro_falhou');
  }

  return (await response.json()) as RegisterResult;
}

export class RegisterScene extends Phaser.Scene {
  private overlay?: HTMLDivElement;
  private background!: Phaser.GameObjects.Image;

  constructor() {
    super('RegisterScene');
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
        <h1 class="wua-titulo">Criar conta</h1>
        <p class="wua-sub">Escolha um usuário e uma senha para começar.</p>
        <svg class="wua-divider" viewBox="0 0 340 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 4 5.2 Q 86 4.1, 170 5.3 Q 254 6.1, 336 4.9"
                fill="none" stroke="var(--game-line)" stroke-width="1.8" stroke-linecap="round" />
        </svg>
        <div>
          <label class="wua-label" for="wua-reg-user">Usuário</label>
          <input id="wua-reg-user" class="wua-input" name="usuario" placeholder="Seu usuário" autocomplete="username" required autofocus />
        </div>
        <div>
          <label class="wua-label" for="wua-reg-pass">Senha</label>
          <input id="wua-reg-pass" class="wua-input" name="senha" type="password" placeholder="Sua senha" autocomplete="new-password" required />
        </div>
        <p data-erro class="wua-erro" role="alert"></p>
        <button type="submit" class="wua-btn wua-btn--block">Cadastrar</button>
        <div class="wua-actions">
          <button type="button" class="wua-btn wua-btn--gray wua-btn--sm" data-ir-login>Já tenho conta</button>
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
      try { localStorage.setItem('wua.tema', proximo); } catch { /* ignore */ }
      updateThemeLabel();
    });

    overlay.querySelector('[data-ir-login]')?.addEventListener('click', () => {
      this.scene.start('LoginScene');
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

      if (senha.length < 4) {
        erro.textContent = 'A senha deve ter pelo menos 4 caracteres.';
        return;
      }

      botao.disabled = true;
      botao.textContent = 'Cadastrando...';
      erro.textContent = '';

      try {
        const criado = await registerUser(usuario, senha);
        const sessao =
          criado.token
            ? { jogador_id: criado.jogador_id, token: criado.token, perfil: criado.perfil ?? 'jogador' }
            : await login(usuario, senha);

        setProgressUser(sessao.jogador_id);
        if (sessao.perfil === 'jogador') {
          const jogadorId = Number(sessao.jogador_id);
          if (Number.isFinite(jogadorId)) {
            telemetry.iniciarSessao(sessao.token, jogadorId);
          }
        }
        this.scene.start('StartScene');
      } catch (err) {
        if (err instanceof Error && err.message === 'usuario_existente') {
          erro.textContent = 'Já existe um usuário com esse nome.';
        } else {
          erro.textContent = 'Não foi possível concluir o cadastro.';
        }
        botao.disabled = false;
        botao.textContent = 'Cadastrar';
      }
    });

    document.body.appendChild(overlay);
    return overlay;
  }
}
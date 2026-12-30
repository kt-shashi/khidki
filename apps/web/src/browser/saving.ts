import type { JobToSave } from '@/features/saved/store';
import { askWhetherOpen } from '@khidki/core/browser';
import { savedJobs } from './saved-jobs';

/** An element whose looks depend on what is saved. */
abstract class SavingElement extends HTMLElement {
  #stop: (() => void) | undefined;

  connectedCallback() {
    this.#stop = savedJobs.watch(() => this.show());
    this.show();
  }

  disconnectedCallback() {
    this.#stop?.();
  }

  /** The job this element is about, written into its data attributes when the page was built. */
  protected get job(): JobToSave {
    const { id = '', path = '', title = '', company = '', place = '' } = this.dataset;
    return { id, path, title, company, place };
  }

  protected abstract show(): void;
}

/** The small bookmark on each row of a list. */
class SaveJob extends SavingElement {
  override connectedCallback() {
    super.connectedCallback();
    this.querySelector('button')?.addEventListener('click', () => savedJobs.toggle(this.job));
  }

  protected show() {
    const saved = savedJobs.find(this.job.id) !== undefined;
    this.querySelector('button')?.setAttribute('aria-pressed', String(saved));
  }
}

/** The buttons on a job's own page: apply while it is open, keep it, and remember having applied. */
class ApplyPanel extends SavingElement {
  override connectedCallback() {
    super.connectedCallback();
    this.#button('save')?.addEventListener('click', () => savedJobs.toggle(this.job));
    this.#button('applied')?.addEventListener('click', () =>
      savedJobs.markApplied(this.job, !savedJobs.find(this.job.id)?.appliedAt),
    );
    void this.#check();
  }

  protected show() {
    const saved = savedJobs.find(this.job.id);
    this.#set('save', saved !== undefined, saved ? 'Saved' : 'Save');
    this.#set('applied', Boolean(saved?.appliedAt), saved?.appliedAt ? 'You applied' : 'Mark as applied');
  }

  /** Ask the employer's hiring system now, so that nobody follows a link to a closed job. */
  async #check() {
    const { check, find, system = '' } = this.dataset;
    const status = this.querySelector<HTMLElement>('[data-status]');
    if (!check || !status) return;
    const answer = await askWhetherOpen(check, find);
    if (answer === 'unknown') return;
    status.dataset['status'] = answer;
    status.textContent =
      answer === 'open'
        ? `Open. ${system} confirmed it just now.`
        : 'Closed. The employer took this job down after we last looked.';
    if (answer === 'closed') this.querySelectorAll('[data-apply]').forEach((part) => part.remove());
  }

  #button(act: string): HTMLButtonElement | null {
    return this.querySelector<HTMLButtonElement>(`button[data-act="${act}"]`);
  }

  #set(act: string, pressed: boolean, label: string) {
    const button = this.#button(act);
    button?.setAttribute('aria-pressed', String(pressed));
    const text = button?.querySelector('span');
    if (text) text.textContent = label;
  }
}

/** How many jobs are saved, beside the link in the header. */
class SavedCount extends SavingElement {
  protected show() {
    const count = savedJobs.all().length;
    this.textContent = count > 0 ? String(count) : '';
  }
}

customElements.define('save-job', SaveJob);
customElements.define('apply-panel', ApplyPanel);
customElements.define('saved-count', SavedCount);

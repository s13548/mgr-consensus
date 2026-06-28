import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
} from '@angular/core';

@Component({
  selector: 'app-card',
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'animate.enter': 'enter-animation',
    'animate.exit': 'exit-animation',
    '[class.no-padding]': 'noPadding()',
    '[class.from-left]': 'animationDirection() === "left"',
    '[class.from-right]': 'animationDirection() === "right"',
    '[class.from-top]': 'animationDirection() === "top"',
    '[class.from-bottom]': 'animationDirection() === "bottom"',
  },
})
export class CardComponent {
  public readonly title = input<string>();
  public readonly animationDirection = input.required<AnimationDirection>();
  public readonly noPadding = input(false, { transform: booleanAttribute });

  protected get enterAnimation(): string {
    return `enter-animation-${this.animationDirection()}`;
  }

  protected get exitAnimation(): string {
    return `exit-animation-${this.animationDirection()}`;
  }
}

type AnimationDirection = 'left' | 'right' | 'top' | 'bottom';

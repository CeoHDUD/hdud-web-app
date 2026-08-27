import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from 'react';

type CommonProps = {
  children: ReactNode;
  icon?: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
};

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: never };
type AnchorProps = CommonProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export type EditorialButtonProps = ButtonProps | AnchorProps;

export function EditorialButton(props: EditorialButtonProps) {
  const { children, icon, variant = 'secondary', className = '', ...rest } = props;
  const classes = ['hdud-editorial-button', `hdud-editorial-button--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      <span>{children}</span>
    </>
  );

  if ('href' in rest && rest.href) {
    return (
      <a className={classes} {...rest}>
        {content}
      </a>
    );
  }

  return (
    <button className={classes} type="button" {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      {content}
    </button>
  );
}

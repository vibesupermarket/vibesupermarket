import { splitProps, type ComponentProps, type ValidComponent } from 'solid-js'
import { Root as ButtonPrimitive } from '@kobalte/core/button'
import { cva, type VariantProps } from 'class-variance-authority'

// Adapted from the shadcn-solid Button registry component.
export const buttonVariants = cva('motion-toggle', {
  variants: { variant: { default: '' } },
  defaultVariants: { variant: 'default' },
})

export type ButtonProps<T extends ValidComponent = 'button'> = ComponentProps<typeof ButtonPrimitive<T>> & VariantProps<typeof buttonVariants>

export const Button = <T extends ValidComponent = 'button'>(props: ButtonProps<T>) => {
  const [local, rest] = splitProps(props as ButtonProps, ['class', 'variant'])
  return <ButtonPrimitive class={buttonVariants({ variant: local.variant, class: local.class })} {...rest} />
}

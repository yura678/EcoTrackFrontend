declare const brand: unique symbol

export type Id<Tag extends string> = string & { readonly [brand]: Tag }

export const Id = <Tag extends string>(value: string): Id<Tag> => value as Id<Tag>

"use client";

/**
 * Lets an app swap the link and image elements Curve UI components render .
 *
 * Without a provider, Curve UI renders a plain `<a>` and `<img>`, so components work in any React app (Vite, Remix, Astro,
 * plain React). Wrap the app once to use your framework's or your own components instead:
 *
 *   import Link from "next/link";
 *   import Image from "next/image";
 *   import { CurveProvider } from "@/components/curve/lib/curve-provider";
 *
 *   <CurveProvider link={Link} image={Image}>{children}</CurveProvider>
 *
 * Any component that accepts these props works, such as a locale-aware Link from next-intl or a React Router Link
 * wrapped to map `href` to `to`.
 */
import { createContext, createElement, useContext, useMemo, type AnchorHTMLAttributes, type ComponentType, type ImgHTMLAttributes, type ReactNode, type Ref } from "react";

/** The props Curve UI passes to a link: an href plus ordinary anchor attributes. */
export interface CurveLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  ref?: Ref<HTMLAnchorElement>;
}

/**
 * The props Curve UI passes to an image. A subset of next/image's props, so next/image can be passed as is: either `fill`
 * (cover the positioned parent) or `width` and `height`, plus `sizes` and `priority` as hints.
 */
export interface CurveImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "width" | "height" | "loading" | "srcSet"> {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** Fills the nearest positioned parent, like next/image's `fill`. */
  fill?: boolean;
  /** Loads the image eagerly with high priority, like next/image's `priority`. */
  priority?: boolean;
  loading?: "eager" | "lazy";
  ref?: Ref<HTMLImageElement>;
}

export type CurveLinkComponent = ComponentType<CurveLinkProps>;
export type CurveImageComponent = ComponentType<CurveImageProps>;

/** The default link: a plain anchor. */
export function CurveAnchor(props: CurveLinkProps) {
  return <a {...props} />;
}

const fillStyle = { position: "absolute", inset: 0, width: "100%", height: "100%" } as const;

/** The default image: a plain, lazily decoded `<img>` that understands `fill` and `priority`. */
export function CurveImg({ alt, fill, priority, loading, style, ...props }: CurveImageProps) {
  // eslint-disable-next-line @next/next/no-img-element -- the framework-free default; pass next/image through CurveProvider instead.
  return <img alt={alt} decoding="async" {...props} loading={loading ?? (priority ? "eager" : "lazy")} fetchPriority={priority ? "high" : props.fetchPriority} style={fill ? { ...fillStyle, ...style } : style} />;
}

interface CurveComponents {
  link: CurveLinkComponent;
  image: CurveImageComponent;
}

const CurveContext = createContext<CurveComponents>({ link: CurveAnchor, image: CurveImg });

export interface CurveProviderProps {
  /** The link component Curve UI renders for navigation, such as next/link or your own wrapped Link. Defaults to `<a>`. */
  link?: CurveLinkComponent;
  /** The image component Curve UI renders for photos, such as next/image. Defaults to `<img>`. */
  image?: CurveImageComponent;
  children: ReactNode;
}

/** Sets the link and image components for every Curve UI component inside it. Nested providers inherit what they do not set. */
export function CurveProvider({ link, image, children }: CurveProviderProps) {
  const parent = useContext(CurveContext);
  const value = useMemo(() => ({ link: link ?? parent.link, image: image ?? parent.image }), [link, image, parent]);
  return <CurveContext.Provider value={value}>{children}</CurveContext.Provider>;
}

/** The link component from the nearest CurveProvider, or a plain anchor. */
export const useCurveLink = () => useContext(CurveContext).link;
/** The image component from the nearest CurveProvider, or a plain img. */
export const useCurveImage = () => useContext(CurveContext).image;

/** What Curve UI components render for a link: the provider's link component, or a plain anchor. */
export function CurveLink(props: CurveLinkProps) {
  return createElement(useCurveLink(), props);
}

/** What Curve UI components render for an image: the provider's image component, or a plain img. */
export function CurveImage(props: CurveImageProps) {
  return createElement(useCurveImage(), props);
}

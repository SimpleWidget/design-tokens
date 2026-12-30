/*
 * Generated from design-tokens/tokens.json by scripts/build-tokens.mjs — DO NOT EDIT BY HAND.
 */

export const colors = {
  default: '#f0f0f0',
  primary: '#2d5af1',
  success: '#52b35e',
  warning: '#fcc202',
  danger: '#ff0200',
  info: '#909399',
  light: {
    default: '#f9f9f9',
    primary: '#e8edfd',
    success: '#e8f5e6',
    warning: '#fef9e0',
    danger: '#ffe8e8',
    info: '#e8e8ef',
  },
  text: {
    default: '#333333',
    primary: '#ffffff',
    success: '#333333',
    warning: '#333333',
    danger: '#333333',
    info: '#333333',
    light: {
      default: '#333333',
      primary: '#2d5af1',
      success: '#52b35e',
      warning: '#fcc202',
      danger: '#ff0200',
      info: '#909399',
    },
  },
  hover: {
    default: '#e0e0e0',
    primary: '#5d80f1',
    success: '#72c773',
    warning: '#fdd035',
    danger: '#ff3333',
    info: '#a3a3ad',
  },
  active: {
    default: '#d0d0d0',
    primary: '#2846c9',
    success: '#429a4a',
    warning: '#e3b202',
    danger: '#e00200',
    info: '#7878a1',
  },
} as const;

export const sizes = {
  large: '40px',
  middle: '35px',
  small: '30px',
  mini: '25px',
} as const;

export const borderRadius = '2px';

export const fontSizes = {
  large: '15px',
  middle: '14px',
  small: '13px',
  mini: '12px',
} as const;

export type ColorType = keyof typeof colors;
export type SizeType = keyof typeof sizes;

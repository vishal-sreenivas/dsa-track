// Line patterns shared by problems, written to match every supported language.
export const incL = /^\s*(?:l\s*\+=\s*1|l\s*\+\+|\+\+\s*l|l\s*=\s*l\s*\+\s*1)\s*;?\s*$/;
export const decR = /^\s*(?:r\s*-=\s*1|r\s*--|--\s*r|r\s*=\s*r\s*-\s*1)\s*;?\s*$/;
export const bothLR = /\bl\s*(\+\+|\+=\s*1)\s*[;,]\s*r\s*(--|-=\s*1)|\+\+l\s*[;,]\s*--r/;   // "l++; r--;" on one line

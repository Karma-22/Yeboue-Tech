/** Pour chercher sans se soucier des accents ni des majuscules. */
export const plainText = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

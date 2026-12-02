/** « Chrome sur Android » : pour reconnaître un appareil dans une liste. */
export function describeDevice(agent: string): string {
  const browser = /SamsungBrowser/.test(agent)
    ? "Samsung Internet"
    : /Edg/.test(agent)
      ? "Edge"
      : /Firefox/.test(agent)
        ? "Firefox"
        : /Chrome|CriOS/.test(agent)
          ? "Chrome"
          : /Safari/.test(agent)
            ? "Safari"
            : "Navigateur inconnu";
  const system = /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iPhone" : /Windows/.test(agent) ? "Windows" : /Mac/.test(agent) ? "Mac" : "ordinateur";
  return `${browser} sur ${system}`;
}

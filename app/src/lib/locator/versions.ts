/** Version tags shared by every Locator view. The class matches a colour in global.css (.vtag.<cls>). */
export type VKey = 'sword' | 'shield' | 'pikachu' | 'eevee' | 'bd' | 'sp' | 'scarlet' | 'violet';
export const VERSION_NAME: Record<VKey, string> = {
  sword: 'Sword', shield: 'Shield', pikachu: 'Pikachu', eevee: 'Eevee', bd: 'Brilliant Diamond', sp: 'Shining Pearl', scarlet: 'Scarlet', violet: 'Violet'
};

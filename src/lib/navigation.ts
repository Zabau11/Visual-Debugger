export type NavigationItem = {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
};

export const navigationItems: NavigationItem[] = [
  {
    href: "/dashboard",
    label: "Panou",
    shortLabel: "PN",
    description: "Cockpit-ul zilnic al elevului",
  },
  {
    href: "/paths",
    label: "Trasee de invatare",
    shortLabel: "TI",
    description: "Harta de competente, capitole, deblocari",
  },
  {
    href: "/problems",
    label: "Arhiva de probleme",
    shortLabel: "AP",
    description: "Arhiva filtrabila de probleme",
  },
  {
    href: "/playground",
    label: "Laborator",
    shortLabel: "LB",
    description: "Mod provocare si laborator cinematic",
  },
  {
    href: "/contests",
    label: "Concursuri",
    shortLabel: "CN",
    description: "Program, camera de asteptare si reluari",
  },
  {
    href: "/arena",
    label: "Arena",
    shortLabel: "1V1",
    description: "Dueluri in timp real si clasament",
  },
  {
    href: "/community",
    label: "Comunitate",
    shortLabel: "CM",
    description: "Review-uri vizuale si mentori",
  },
  {
    href: "/settings",
    label: "Setari",
    shortLabel: "ST",
    description: "Editor, cont, notificari",
  },
];

export const demoRoles = {
  teacher: { username: "demo", label: "öğretmen", name: "Demo Öğretmen" },
  student: { username: "ogrenci", label: "öğrenci", name: "Ece Örnek" },
  parent: { username: "veli", label: "veli", name: "Ece Örnek’in velisi" }
};
export type DemoRole = keyof typeof demoRoles;

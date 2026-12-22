export type AppConfirmation =
  | "rotateKey"
  | "rotateSecret"
  | "uninstall"
  | "delete";

export type AppAction = "edit" | "install" | AppConfirmation;

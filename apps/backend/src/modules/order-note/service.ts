import { MedusaService } from "@medusajs/framework/utils";
import { OrderNote } from "./models";

class OrderNoteModuleService extends MedusaService({ OrderNote }) {}

export default OrderNoteModuleService;

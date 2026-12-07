import { ApiClient } from "./client/api";
import { Page } from "./ui/page";

const page: Page = new Page(new ApiClient());
void page.start();
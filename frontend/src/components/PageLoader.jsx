import { LoaderCircle } from "lucide-react";

const PageLoader = () => {
  return (
    <div className="flex items-center justify-center h-screen">
      <LoaderCircle className="animate-spin" />
    </div>
  );
};

export default PageLoader;

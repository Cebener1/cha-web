import { BrandLoadingMark } from '@/components/BrandLoadingMark';

export default function RouteLoading() {
  return (
    <div className="cha-route-loading" aria-busy="true">
      <BrandLoadingMark label="Loading admin page" caption="Creative Hands Academy" />
    </div>
  );
}

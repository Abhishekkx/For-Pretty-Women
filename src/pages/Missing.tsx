import { RibbonButton, RibbonLink } from '../components/RibbonButton'

export const Missing = ({ code, onFind }: { code: string; onFind: () => void }) => (
  <div className="page shop"><h1>{code ? `Nothing is tagged ${code}` : 'This hanger is empty'}</h1>
    <div className="empty"><p>{code ? 'The piece may have sold out and come down. Check the code in the video, or browse what’s here now.' : 'That page doesn’t exist. The pieces do.'}</p>
      <div className="row"><RibbonLink to="/shop">See all pieces</RibbonLink><RibbonButton tone="pale" onClick={onFind}>Find a code</RibbonButton></div></div>
  </div>
)

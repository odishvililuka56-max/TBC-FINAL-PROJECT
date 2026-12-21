import { Bot, UserRound } from 'lucide-react';
import AssistantProductCard from './AssistantProductCard';
import PCConfigurationCard from './PCConfigurationCard';
import ProductComparison from './ProductComparison';

export default function AssistantMessage({ message, canSaveBuild, savingBuild, onSaveBuild }) {
  const isUser = message.role === 'user';
  const result = message.result;

  return (
    <article className={`assistant-message ${isUser ? 'from-user' : 'from-assistant'}`}>
      <span className="assistant-message-avatar">{isUser ? <UserRound size={17}/> : <Bot size={17}/>}</span>
      <div className="assistant-message-body">
        <div className="assistant-message-bubble">{message.text}</div>
        {result?.dataWarnings?.length > 0 && (
          <div className="assistant-warning-list">{result.dataWarnings.map(warning => <p key={warning}>{warning}</p>)}</div>
        )}
        {result?.limitedData && <p className="assistant-limited-note">ზოგი რეკომენდაციის მახასიათებლები მონაცემთა ბაზაში შეზღუდულია.</p>}
        {result?.products?.length > 0 && (
          <div className="assistant-product-list">{result.products.map(item => <AssistantProductCard key={item.product._id} item={item}/>)}</div>
        )}
        {result?.alternatives?.length > 0 && (
          <div className="assistant-product-list">{result.alternatives.map(item => <AssistantProductCard key={item.product._id} item={item}/>)}</div>
        )}
        {result?.configuration && (
          <PCConfigurationCard
            configuration={result.configuration}
            buildInput={result.status === 'ready' ? result.buildInput : null}
            canSave={canSaveBuild}
            saving={savingBuild}
            onSave={onSaveBuild}
          />
        )}
        {result?.alternative && <PCConfigurationCard configuration={result.alternative}/>}
        {result?.items?.length > 0 && <ProductComparison items={result.items}/>}
      </div>
    </article>
  );
}

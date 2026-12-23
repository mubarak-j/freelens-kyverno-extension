import { Renderer } from "@freelensapp/extensions";
import {
  getImageMessage,
  getImageState,
  getValidationActions,
  type ImagePolicyObject,
  isAdmission,
  isBackground,
} from "../api/image-policy";
import { ImageValidatingPolicy, ImageValidatingPolicyApi } from "../api/imagevalidatingpolicy/imagevalidatingpolicy-v1";
import {
  NamespacedImageValidatingPolicy,
  NamespacedImageValidatingPolicyApi,
} from "../api/namespacedimagevalidatingpolicy/namespacedimagevalidatingpolicy-v1";
import { ListPage } from "../components/list-page";
import { PolicyState } from "../components/policy-state";
import styles from "./classic-policies.module.scss";

import type { PageAccess } from "../api/access";

const {
  Component: { KubeObjectAge, KubeObjectListLayout, LinkToNamespace, WithTooltip },
} = Renderer;

type ImagePolicy = ImageValidatingPolicy | NamespacedImageValidatingPolicy;
type ImagePolicyModel = typeof ImageValidatingPolicy | typeof NamespacedImageValidatingPolicy;
type ImagePolicyStore = Renderer.K8sApi.KubeObjectStore<ImagePolicy>;
type AnyApi = Renderer.K8sApi.KubeApi<Renderer.K8sApi.KubeObject>;

function createProbeApi(model: ImagePolicyModel): AnyApi {
  return (model === ImageValidatingPolicy
    ? new ImageValidatingPolicyApi({ objectConstructor: ImageValidatingPolicy, autoRegister: false })
    : new NamespacedImageValidatingPolicyApi({
        objectConstructor: NamespacedImageValidatingPolicy,
        autoRegister: false,
      })) as unknown as AnyApi;
}

const yesNo = (value: boolean) => (value ? "Yes" : "No");
const formatActions = (policy: ImagePolicyObject) => getValidationActions(policy).join(", ");

function ImagePoliciesList({
  model,
  store,
  access,
}: {
  model: ImagePolicyModel;
  store: ImagePolicyStore;
  access: PageAccess;
}) {
  return (
    <KubeObjectListLayout<ImagePolicy, Renderer.K8sApi.KubeApi<ImagePolicy>>
      tableId={`${model.crd.plural}Table`}
      className={styles.list}
      store={store}
      isReady={access.state !== "loading"}
      sortingCallbacks={{
        name: (object: ImagePolicy) => object.getName(),
        namespace: (object: ImagePolicy) => object.getNs() ?? "",
        action: (object: ImagePolicy) => formatActions(object),
        background: (object: ImagePolicy) => yesNo(isBackground(object)),
        admission: (object: ImagePolicy) => yesNo(isAdmission(object)),
        rules: (object: ImagePolicy) => object.spec.validations?.length ?? 0,
        state: (object: ImagePolicy) => getImageState(object),
        message: (object: ImagePolicy) => getImageMessage(object) ?? "",
        age: (object: ImagePolicy) => object.getCreationTimestamp(),
      }}
      searchFilters={[(object: ImagePolicy) => object.getSearchFields()]}
      renderHeaderTitle={model.crd.title}
      renderTableHeader={[
        { title: "Name", sortBy: "name", className: styles.name },
        model.namespaced ? { title: "Namespace", sortBy: "namespace", className: styles.namespace } : undefined,
        { title: "Actions", sortBy: "action", className: styles.action },
        { title: "Background", sortBy: "background", className: styles.flag },
        { title: "Admission", sortBy: "admission", className: styles.flag },
        { title: "Validations", sortBy: "rules", className: styles.flag },
        { title: "State", sortBy: "state", className: styles.state },
        { title: "Message", sortBy: "message", className: styles.messageCell },
        { title: "Age", sortBy: "age", className: styles.age },
        // The host gives a cell the header entry of the same index, so both lists leave out the same column.
      ].filter((header) => header !== undefined)}
      renderTableContents={(object: ImagePolicy) =>
        [
          <WithTooltip key="name">{object.getName()}</WithTooltip>,
          model.namespaced ? <LinkToNamespace key="namespace" namespace={object.getNs()} /> : undefined,
          <WithTooltip key="action">{formatActions(object)}</WithTooltip>,
          yesNo(isBackground(object)),
          yesNo(isAdmission(object)),
          String(object.spec.validations?.length ?? 0),
          <PolicyState key="state" state={getImageState(object)} />,
          <WithTooltip key="message">{getImageMessage(object) ?? "N/A"}</WithTooltip>,
          <KubeObjectAge key="age" object={object} />,
        ].filter((cell) => cell !== undefined)
      }
    />
  );
}

const ImagePoliciesPage = ({ model }: { model: ImagePolicyModel }) => (
  <ListPage model={model} createProbeApi={() => createProbeApi(model)}>
    {(store, access) => <ImagePoliciesList model={model} store={store as ImagePolicyStore} access={access} />}
  </ListPage>
);

export const ImageValidatingPoliciesPage = () => <ImagePoliciesPage model={ImageValidatingPolicy} />;
export const NamespacedImageValidatingPoliciesPage = () => (
  <ImagePoliciesPage model={NamespacedImageValidatingPolicy} />
);

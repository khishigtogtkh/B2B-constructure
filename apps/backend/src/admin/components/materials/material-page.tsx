import {
  ArrowUpRightOnBox,
  PencilSquare,
  Photo,
  Plus,
  Trash,
} from "@medusajs/icons";
import {
  Alert,
  Badge,
  Button,
  Container,
  Heading,
  Hint,
  IconButton,
  Input,
  Select,
  StatusBadge,
  Text,
  Textarea,
  toast,
  usePrompt,
} from "@medusajs/ui";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { cleanName } from "../../hooks/api/categories";
import {
  Material,
  useDeleteMaterial,
  useMaterial,
  useUpdateMaterial,
} from "../../hooks/api/materials";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import { CategoriesField } from "../categories/categories-field";
import { ActionMenu, DetailRow, LongText } from "../common";
import { ImagesField } from "./images-field";
import {
  createMaterialForm,
  MaterialForm,
  toMaterialInput,
  validateMaterialForm,
} from "./material-form";
import { VariantsEdit, VariantsView } from "./material-variants-rows";
import { createSpecRow, readSpecs, SPEC_EXAMPLES, SpecRow } from "./specs";
import { STATUSES } from "./statuses";
import { createVariantRow } from "./variants";

/** Why customers can't order it, though it is in the store. */
const findProblems = ({ status, variants, can_be_picked_up }: Material) => {
  if (status !== "published") {
    return [];
  }

  const unpriced = variants.filter(({ price }) => price === null);

  return [
    ...(variants.length ? [] : ["Хувилбар алга. «Засварлах» дарж нэмнэ үү."]),
    ...(unpriced.length
      ? [`Үнэ оруулаагүй: ${unpriced.map(({ name }) => name).join(", ")}.`]
      : []),
    ...(can_be_picked_up
      ? []
      : [
          "Агуулахаас авах тохиргоо дутуу. «Засварлах», дараа нь «Хадгалах» дарахад систем өөрөө засна.",
        ]),
  ];
};

const MaterialView = ({ material }: { material: Material }) => {
  const specs = Object.entries(readSpecs(material.metadata));

  return (
    <>
      <VariantsView variants={material.variants} />
      <DetailRow label="Зураг">
        {material.images.length ? (
          <div className="flex flex-wrap gap-2">
            {material.images.map(({ url }) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                <img
                  src={url}
                  alt=""
                  className="shadow-elevation-card-rest size-16 rounded-md object-cover"
                />
              </a>
            ))}
          </div>
        ) : (
          <span className="text-ui-fg-muted">Зураг алга</span>
        )}
      </DetailRow>
      <DetailRow label="Ангилал">
        {material.categories.length ? (
          <div className="flex flex-wrap gap-1">
            {material.categories.map(({ id, name }) => (
              <Badge key={id} size="2xsmall" asChild>
                <Link to={`/categories/${id}`}>{cleanName(name)}</Link>
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-ui-fg-muted">Ангилалгүй</span>
        )}
      </DetailRow>
      {material.description && (
        <DetailRow label="Тайлбар">
          <LongText text={material.description} />
        </DetailRow>
      )}
      {specs.map(([name, value]) => (
        <DetailRow key={name} label={name}>
          <span className="break-words">{value}</span>
        </DetailRow>
      ))}
    </>
  );
};

const MaterialEdit = ({
  form,
  errors,
  onChange,
}: {
  form: MaterialForm;
  errors: Record<string, string>;
  onChange: (patch: Partial<MaterialForm>) => void;
}) => {
  const updateSpec = (key: number, patch: Partial<SpecRow>) =>
    onChange({
      specs: form.specs.map((row) =>
        row.key === key ? { ...row, ...patch } : row
      ),
    });

  return (
    <>
      <VariantsEdit
        rows={form.variants}
        errors={errors}
        onChange={(variants) => onChange({ variants })}
      />
      <div className="px-6 py-3">
        <Button
          type="button"
          size="small"
          variant="secondary"
          disabled={form.variants.length >= 100}
          onClick={() =>
            onChange({ variants: [...form.variants, createVariantRow()] })
          }
        >
          <Plus />
          Хувилбар нэмэх
        </Button>
      </div>
      <DetailRow label="Зураг">
        <ImagesField
          value={form.images}
          onChange={(images) => onChange({ images })}
        />
      </DetailRow>
      <DetailRow label="Ангилал">
        <CategoriesField
          value={form.categories}
          onChange={(categories) => onChange({ categories })}
        />
      </DetailRow>
      <DetailRow label="Тайлбар">
        <Textarea
          aria-label="Тайлбар"
          rows={4}
          maxLength={5000}
          value={form.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </DetailRow>
      {form.specs.map(({ key, name, value }) => (
        <DetailRow
          key={key}
          label={
            <>
              <Input
                size="small"
                aria-label="Үзүүлэлтийн нэр"
                placeholder="Хатах хугацаа"
                maxLength={100}
                value={name}
                onChange={(e) => updateSpec(key, { name: e.target.value })}
              />
              {errors[`spec-${key}`] && (
                <Hint variant="error" className="mt-1">
                  {errors[`spec-${key}`]}
                </Hint>
              )}
            </>
          }
        >
          <div className="flex items-center gap-x-2">
            <div className="flex-1">
              <Input
                size="small"
                aria-label={`${name || "Үзүүлэлт"}: утга`}
                placeholder={
                  SPEC_EXAMPLES[name] && `Жишээ: ${SPEC_EXAMPLES[name]}`
                }
                maxLength={500}
                value={value}
                onChange={(e) => updateSpec(key, { value: e.target.value })}
              />
            </div>
            <IconButton
              type="button"
              size="small"
              variant="transparent"
              aria-label={`${name || "Үзүүлэлт"}: хасах`}
              onClick={() =>
                onChange({ specs: form.specs.filter((row) => row.key !== key) })
              }
            >
              <Trash />
            </IconButton>
          </div>
        </DetailRow>
      ))}
      <div className="px-6 py-3">
        <Button
          type="button"
          size="small"
          variant="secondary"
          disabled={form.specs.length >= 50}
          onClick={() => onChange({ specs: [...form.specs, createSpecRow()] })}
        >
          <Plus />
          Үзүүлэлт нэмэх
        </Button>
      </div>
    </>
  );
};

/**
 * Everything about a product in one table, changed and saved together. Stands
 * in for the separate sections of the dashboard's own product page.
 */
export const MaterialPage = ({ id }: { id: string }) => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const prompt = usePrompt();
  const { data, isError } = useMaterial(id);
  const { mutateAsync: save, isPending: isSaving } = useUpdateMaterial(id);
  const { mutateAsync: deleteMaterial } = useDeleteMaterial();
  const [form, setForm] = useState<MaterialForm>();
  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const material = data?.material;
  // The product list opens it ready to change
  const opensForm = params.has("edit");

  const askToLeave = useUnsavedChanges(isDirty);

  const startEditing = (material: Material) => {
    setForm(createMaterialForm(material));
    setErrors({});
    setIsDirty(false);
  };

  const stopEditing = () => {
    setForm(undefined);
    setErrors({});
    setIsDirty(false);
  };

  useEffect(() => {
    if (opensForm && material) {
      startEditing(material);
      setParams(
        (params) => {
          params.delete("edit");
          return params;
        },
        { replace: true }
      );
    }
  }, [opensForm, material]);

  if (!material) {
    return (
      <Container className="flex h-[200px] items-center justify-center">
        <Text
          size="small"
          className={isError ? "text-ui-fg-error" : "text-ui-fg-subtle"}
        >
          {isError ? "Барааг ачаалж чадсангүй." : "Уншиж байна…"}
        </Text>
      </Container>
    );
  }

  const update = (patch: Partial<MaterialForm>) => {
    setForm((form) => form && { ...form, ...patch });
    setErrors({});
    setIsDirty(true);
  };

  const handleCancel = async () => {
    if (!isDirty || (await askToLeave())) {
      stopEditing();
    }
  };

  const handleSave = async () => {
    if (!form) {
      return;
    }

    const errors = validateMaterialForm(form);

    if (Object.keys(errors).length) {
      setErrors({ ...errors, save: "Улаанаар тэмдэглэсэн хэсгийг засна уу." });
      return;
    }

    const removed = material.variants.filter(
      ({ id }) => !form.variants.some(({ saved }) => saved?.id === id)
    );

    if (removed.length) {
      const isConfirmed = await prompt({
        title: "Хувилбар устгах уу?",
        description: `${removed
          .map(({ name }) => `«${name}»`)
          .join(", ")} устна. Буцаах боломжгүй.`,
        confirmText: "Устгаад хадгалах",
        cancelText: "Цуцлах",
      });

      if (!isConfirmed) {
        return;
      }
    }

    try {
      await save(toMaterialInput(form));
      stopEditing();
      toast.success("Бараа хадгалагдлаа");
    } catch (e) {
      setErrors({ save: (e as Error).message });
    }
  };

  const handleDelete = async () => {
    const isConfirmed = await prompt({
      title: `«${material.title}» барааг устгах уу?`,
      description:
        "Буцаах боломжгүй. Түр нуух бол барааг засаад «Ноорог» болгоно уу.",
      confirmText: "Устгах",
      cancelText: "Цуцлах",
    });

    if (!isConfirmed) {
      return;
    }

    try {
      await deleteMaterial(id);
      toast.success(`«${material.title}» устлаа`);
      navigate("/products", { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const problems = findProblems(material);
  const status = STATUSES[material.status];

  return (
    <div className="flex flex-col gap-y-3" data-material-page>
      {!form && problems.length > 0 && (
        <Alert variant="warning">
          <span className="font-medium">
            Энэ барааг бүрэн захиалах боломжгүй байна.
          </span>
          {problems.map((problem) => (
            <p key={problem}>{problem}</p>
          ))}
        </Alert>
      )}
      <Container className="divide-y p-0">
        <div className="flex flex-wrap items-center gap-4 px-6 py-4">
          <div className="bg-ui-bg-component shadow-elevation-card-rest flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md">
            {material.images.length ? (
              <img
                src={material.images[0].url}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <Photo className="text-ui-fg-subtle" />
            )}
          </div>
          {form ? (
            <div className="flex min-w-0 flex-1 flex-wrap items-start gap-3">
              <div className="min-w-[200px] flex-1">
                <Input
                  autoFocus
                  aria-label="Барааны нэр"
                  maxLength={200}
                  value={form.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
                {errors.title && (
                  <Hint variant="error" className="mt-1">
                    {errors.title}
                  </Hint>
                )}
              </div>
              <Select
                value={form.publish ? "published" : "draft"}
                onValueChange={(status) =>
                  update({ publish: status === "published" })
                }
              >
                <Select.Trigger aria-label="Төлөв" className="w-[170px]">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="published">
                    {STATUSES.published.label}
                  </Select.Item>
                  <Select.Item value="draft">{STATUSES.draft.label}</Select.Item>
                </Select.Content>
              </Select>
            </div>
          ) : (
            <>
              <div className="min-w-0 flex-1">
                <Heading className="break-words">{material.title}</Heading>
              </div>
              <StatusBadge color={status.color}>{status.label}</StatusBadge>
              <Button
                type="button"
                size="small"
                variant="secondary"
                onClick={() => startEditing(material)}
              >
                <PencilSquare />
                Засварлах
              </Button>
              <ActionMenu
                groups={[
                  ...(material.store_url && material.status === "published"
                    ? [
                        {
                          actions: [
                            {
                              icon: <ArrowUpRightOnBox />,
                              label: "Дэлгүүрт үзэх",
                              onClick: () => {
                                window.open(
                                  material.store_url!,
                                  "_blank",
                                  "noreferrer"
                                );
                              },
                            },
                          ],
                        },
                      ]
                    : []),
                  {
                    actions: [
                      {
                        icon: <Trash />,
                        label: "Устгах",
                        onClick: handleDelete,
                      },
                    ],
                  },
                ]}
              />
            </>
          )}
        </div>
        {form ? (
          <MaterialEdit form={form} errors={errors} onChange={update} />
        ) : (
          <MaterialView material={material} />
        )}
        {form && (
          <div className="bg-ui-bg-base sticky bottom-0 flex flex-wrap items-center justify-end gap-2 rounded-b-lg px-6 py-4">
            {errors.save && (
              <Hint variant="error" className="mr-auto" role="alert">
                {errors.save}
              </Hint>
            )}
            <Button
              type="button"
              size="small"
              variant="secondary"
              disabled={isSaving}
              onClick={handleCancel}
            >
              Болих
            </Button>
            <Button
              type="button"
              size="small"
              isLoading={isSaving}
              onClick={handleSave}
            >
              Хадгалах
            </Button>
          </div>
        )}
      </Container>
    </div>
  );
};
